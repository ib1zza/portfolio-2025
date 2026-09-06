/** @type {import("svgo").Config} */
const config = {
  multipass: true,
  js2svg: {
    pretty: false,
    eol: "lf",
    finalNewline: true,
  },
  plugins: [
    {
      name: "preset-default",
      params: {
        overrides: {
          convertShapeToPath: true,
          mergePaths: {
            force: false,
            floatPrecision: 1,
          },
          convertPathData: {
            floatPrecision: 1,
          },
          cleanupNumericValues: {
            floatPrecision: 1,
          },
          convertTransform: {
            floatPrecision: 1,
          },
        },
      },
    },
  ],
};

export default config;
