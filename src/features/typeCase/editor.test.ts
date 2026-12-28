import { describe, expect, it } from "vitest";
import { depot } from "./depot";
import { edit, groups, newCase, stroke } from "./editor";
import { encodeFace, fontName, readFace, sourceTable, standard } from "./project";
import { bit } from "./matrix";
import { buildFont } from "./font";

describe("Editable Type Case font", () => {
  it("writes its complete source alongside a usable TrueType and opens every letter", () => {
    const letter = "Ё";
    const glyph = stroke(depot[letter],{x:1,y:5},{x:8,y:5},true);
    const face = {family:"Ночной трамвай",glyphs:{...depot,[letter]:glyph}};
    const source = new TextEncoder().encode(encodeFace(face));
    const file = buildFont(face.glyphs, face.family, source);
    expect(source.length).toBeLessThan(32768);
    expect(new DataView(file.buffer).getUint32(0)).toEqual(65536);
    expect(sourceTable(file.buffer)).toEqual(face);
    const letters = Array.from(groups(face).join(""));
    expect(letters.sort()).toEqual(Object.keys(depot).sort());
    expect(new Set(letters).size).toEqual(letters.length);
    expect(fontName(" Tram / № 9. ")).toEqual("Tram  № 9");
  });

  it("rejects foreign, truncated and malformed files without constructing glyphs", () => {
    const font = buildFont(depot,standard.family);
    expect(() => sourceTable(font.buffer)).toThrow();
    const text = encodeFace(standard);
    const ttf = buildFont(depot,standard.family,new TextEncoder().encode(text));
    expect(() => sourceTable(ttf.buffer.slice(0,20))).toThrow();
    const data = JSON.parse(text);
    data[2][4][3] = 512;
    expect(() => readFace(JSON.stringify(data))).toThrow();
    const duplicate = JSON.parse(text);
    duplicate[2][11] = duplicate[2][7];
    expect(() => readFace(JSON.stringify(duplicate))).toThrow();
    const badWidth = JSON.parse(text);
    badWidth[2][6][1] = 1;
    expect(() => readFace(JSON.stringify(badWidth))).toThrow();
  });

  it("interpolates a fast pen, makes room for its edge and undoes a whole stroke", () => {
    const before = newCase(standard,"i");
    const glyph = stroke(depot.i,{x:1,y:0},{x:8,y:0},true);
    expect(glyph.rows[0]).toBe(255);
    expect(glyph.advance).toBe(10);
    const drawn = edit(before,{type:"draw",glyph});
    expect(edit(drawn,{type:"draw",glyph})).toBe(drawn);
    const selected = edit(drawn,{type:"select",letter:"Б"});
    const undone = edit(selected,{type:"undo"});
    expect(undone.face).toBe(standard);
    expect(undone.letter).toBe("i");
    const redone = edit(undone,{type:"redo"});
    expect(redone.face.glyphs.i).toEqual(glyph);
    expect(redone.face.glyphs.i.rows[0] & bit(8)).toBe(1);
  });
});
