import { describe, expect, it } from "vitest";
import { calculateScore, getCorrectOptionText } from "../shared/scoring";
import { extractTextFromBuffer } from "./fileExtractor";

// Minimal one-slide PPTX containing "Photosynthesis converts light energy".
const SAMPLE_PPTX = [
  "UEsDBBQAAAAIAAAAIVzy7KMrdgAAAIwAAAATAAAAW0NvbnRlbnRfVHlwZXNdLnhtbCWOQQ7CMAwE",
  "vxLlTl1x4ICSXIAf8AErctuIxI5qI4Xfo8J5RzMbnp9O6karrNFvZv0KoHmjhjpJJx6tLrI3NJ1k",
  "X6FjfuFKcJ7nC2RhI7aTHQ6fwp0WfFdzj2HEWoSjH616d/tzRyp67L2WjFaE4VghBfidSF9QSwME",
  "FAAAAAgAAAAhXPg35lmoAAAAIQEAABUAAABwcHQvc2xpZGVzL3NsaWRlMS54bWyNkE3KAjEMhq8y",
  "eAAj38JFqV14AuHzAmUmTgttGpKgM7eX+oO4c/Mki+R5Qzw7LdOw1ELq+LBJZuwAdExYo24bIy21",
  "XJrUaLptMgMLKpJFy41qgb/dbg81Ztq8JPEXySTxlmn+2g+e3fhfpl6Vz4L47DptObZpDT467pAO",
  "C6fUrOlKllCzDmOjK4rpUPKcbEBCmVcPfbJTHuTg4eODZwB8EuF9BDw+E+5QSwECFAMUAAAACAAA",
  "ACFc8uyjK3YAAACMAAAAEwAAAAAAAAAAAAAAgAEAAAAAW0NvbnRlbnRfVHlwZXNdLnhtbFBLAQIU",
  "AxQAAAAIAAAAIVz4N+ZZqAAAACEBAAAVAAAAAAAAAAAAAACAAacAAABwcHQvc2xpZGVzL3NsaWRl",
  "MS54bWxQSwUGAAAAAAIAAgCEAAAAggEAAAAA",
].join("");

function makePdf(text: string): Buffer {
  const stream = `BT /F1 12 Tf 40 700 Td (${text}) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  // Padding keeps the file at a realistic size.
  let pdf = `%PDF-1.4\n%${"x".repeat(8192)}\n`;
  const offsets = objects.map((body, i) => {
    const offset = pdf.length;
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return offset;
  });
  const xref = pdf.length;
  pdf += `xref\n0 6\n0000000000 65535 f \n`;
  pdf += offsets.map(o => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf);
}

describe("scoring", () => {
  const stored = { optionA: "Nucleus", optionB: "Ribosome", optionC: "Vacuole", optionD: "Golgi" };
  const questions = (["A", "B", "C", "D"] as const).map(letter => ({
    correctAnswer: getCorrectOptionText({ ...stored, correctAnswer: letter }),
  }));

  it("gives full marks for all correct answers", () => {
    expect(calculateScore(questions, { 0: "Nucleus", 1: "Ribosome", 2: "Vacuole", 3: "Golgi" })).toBe(4);
  });

  it("does not count wrong or missing answers", () => {
    expect(calculateScore(questions, { 0: "Nucleus", 1: "Golgi" })).toBe(1);
  });
});

describe("text extraction", () => {
  it("handles percent signs in a PDF", async () => {
    expect(await extractTextFromBuffer(makePdf("Growth was 50% of the total"), "pdf")).toContain("50% of the total");
  });

  it("extracts slide text from a PPTX", async () => {
    const file = Buffer.from(SAMPLE_PPTX, "base64");
    expect(await extractTextFromBuffer(file, "pptx")).toContain("Photosynthesis converts light energy");
  });

  it("rejects legacy PPT with a clear message", async () => {
    await expect(extractTextFromBuffer(Buffer.from("legacy"), "ppt")).rejects.toThrow("PPTX");
  });
});
