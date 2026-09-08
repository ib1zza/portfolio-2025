export const getNumericStyleValue = (
  style: CSSStyleDeclaration,
  property: string,
) => parseFloat(style.getPropertyValue(property)) || 0;

export interface ElementBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export const measureElementBounds = (
  element: HTMLElement,
  relativeTo: DOMRect,
  scrollLeft: number,
  scrollTop: number,
): ElementBounds => {
  if (element.hasAttribute("data-scroll-spacer")) {
    return { minX: Infinity, minY: Infinity, maxX: 0, maxY: 0 };
  }

  const rect = element.getBoundingClientRect();
  const style = window.getComputedStyle(element);

  // display: contents or unrendered container with children — measure its children instead
  if (
    element.children.length > 0 &&
    (style.display === "contents" || (rect.width === 0 && rect.height === 0))
  ) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = 0;
    let maxY = 0;

    Array.from(element.children).forEach((child) => {
      const childBounds = measureElementBounds(
        child as HTMLElement,
        relativeTo,
        scrollLeft,
        scrollTop,
      );
      minX = Math.min(minX, childBounds.minX);
      minY = Math.min(minY, childBounds.minY);
      maxX = Math.max(maxX, childBounds.maxX);
      maxY = Math.max(maxY, childBounds.maxY);
    });

    return {
      minX: minX === Infinity ? 0 : minX,
      minY: minY === Infinity ? 0 : minY,
      maxX,
      maxY,
    };
  }

  if (rect.width === 0 && rect.height === 0) {
    // Fallback for jsdom / unrendered elements with inline style or attributes
    const styleTop = parseFloat(element.style.top);
    const styleLeft = parseFloat(element.style.left);
    if (!Number.isNaN(styleTop) && !Number.isNaN(styleLeft)) {
      return {
        minX: styleLeft,
        minY: styleTop,
        maxX: styleLeft + (parseFloat(element.style.width) || 82),
        maxY: styleTop + (parseFloat(element.style.height) || 58),
      };
    }
    const dataX = parseFloat(element.dataset?.x ?? "");
    const dataY = parseFloat(element.dataset?.y ?? "");
    if (!Number.isNaN(dataX) && !Number.isNaN(dataY)) {
      return {
        minX: dataX,
        minY: dataY,
        maxX: dataX + 82,
        maxY: dataY + 58,
      };
    }
    return { minX: Infinity, minY: Infinity, maxX: 0, maxY: 0 };
  }

  const marginLeft = getNumericStyleValue(style, "margin-left");
  const marginTop = getNumericStyleValue(style, "margin-top");
  const marginRight = getNumericStyleValue(style, "margin-right");
  const marginBottom = getNumericStyleValue(style, "margin-bottom");

  return {
    minX: Math.max(0, rect.left - relativeTo.left + scrollLeft - marginLeft),
    minY: Math.max(0, rect.top - relativeTo.top + scrollTop - marginTop),
    maxX: Math.max(0, rect.right - relativeTo.left + scrollLeft + marginRight),
    maxY: Math.max(0, rect.bottom - relativeTo.top + scrollTop + marginBottom),
  };
};

export const getArticleContentSize = (article: HTMLElement) => {
  const articleRect = article.getBoundingClientRect();
  const articleStyle = window.getComputedStyle(article);
  const paddingTop = getNumericStyleValue(articleStyle, "padding-top");
  const paddingRight = getNumericStyleValue(articleStyle, "padding-right");
  const paddingBottom = getNumericStyleValue(articleStyle, "padding-bottom");
  let width = 0;
  let height = 0;

  Array.from(article.children).forEach((child) => {
    const element = child as HTMLElement;
    const rect = element.getBoundingClientRect();
    const style = window.getComputedStyle(element);
    const marginRight = getNumericStyleValue(style, "margin-right");
    const marginBottom = getNumericStyleValue(style, "margin-bottom");

    width = Math.max(
      width,
      rect.right - articleRect.left + marginRight + paddingRight,
    );
    height = Math.max(
      height,
      rect.bottom -
        articleRect.top +
        marginBottom +
        Math.max(paddingBottom, paddingTop),
    );
  });

  return {
    width: Math.ceil(width || article.scrollWidth),
    height: Math.ceil(height || article.scrollHeight),
  };
};

export interface WindowContentSizeResult {
  width: number;
  height: number;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  topOffset: number;
  bottomOffset: number;
  leftOffset: number;
  rightOffset: number;
}

export const getContentSize = (node: HTMLElement): WindowContentSizeResult => {
  const children = Array.from(node.children) as HTMLElement[];

  if (!children.length) {
    return {
      width: node.scrollWidth,
      height: node.scrollHeight,
      minX: 0,
      minY: 0,
      maxX: node.scrollWidth,
      maxY: node.scrollHeight,
      topOffset: 0,
      bottomOffset: 0,
      leftOffset: 0,
      rightOffset: 0,
    };
  }

  if (children.length === 1 && children[0].tagName === "ARTICLE") {
    const size = getArticleContentSize(children[0]);
    return {
      width: size.width,
      height: size.height,
      minX: 0,
      minY: 0,
      maxX: size.width,
      maxY: size.height,
      topOffset: 0,
      bottomOffset: 0,
      leftOffset: 0,
      rightOffset: 0,
    };
  }

  const nodeRect = node.getBoundingClientRect();
  let minX = Infinity;
  let minY = Infinity;
  let maxX = 0;
  let maxY = 0;

  children.forEach((child) => {
    const bounds = measureElementBounds(
      child,
      nodeRect,
      node.scrollLeft,
      node.scrollTop,
    );
    minX = Math.min(minX, bounds.minX);
    minY = Math.min(minY, bounds.minY);
    maxX = Math.max(maxX, bounds.maxX);
    maxY = Math.max(maxY, bounds.maxY);
  });

  const topOffset = minY === Infinity ? 0 : minY;
  const bottomOffset = topOffset > 0 ? topOffset : 0;
  const leftOffset = minX === Infinity ? 0 : minX;
  const rightOffset = leftOffset > 0 ? leftOffset : 0;

  const contentWidth = maxX > 0 ? maxX + rightOffset : 0;
  const contentHeight = maxY > 0 ? maxY + bottomOffset : 0;

  return {
    width: Math.ceil(contentWidth || node.scrollWidth),
    height: Math.ceil(contentHeight || node.scrollHeight),
    minX: minX === Infinity ? 0 : minX,
    minY: minY === Infinity ? 0 : minY,
    maxX,
    maxY,
    topOffset,
    bottomOffset,
    leftOffset,
    rightOffset,
  };
};
