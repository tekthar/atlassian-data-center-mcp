import { crc32, inflateRawSync } from 'node:zlib';
import { buildWorkbook, type WorkbookCell } from '../files/workbook.js';

/** Unpacks the workbook by its ZIP directory, the way Excel does, checking each entry's sizes and checksum. */
function unzip(file: Buffer): Record<string, string> {
  const end = file.lastIndexOf(Buffer.from('504b0506', 'hex'));
  const files: Record<string, string> = {};
  let at = file.readUInt32LE(end + 16);
  for (let n = file.readUInt16LE(end + 10); n > 0; n--) {
    const [checksum, packedSize, size, nameLength] = [file.readUInt32LE(at + 16), file.readUInt32LE(at + 20), file.readUInt32LE(at + 24), file.readUInt16LE(at + 28)];
    const local = file.readUInt32LE(at + 42);
    const start = local + 30 + file.readUInt16LE(local + 26);
    const data = inflateRawSync(file.subarray(start, start + packedSize));
    expect([data.length, crc32(data)]).toEqual([size, checksum]);
    files[file.subarray(at + 46, at + 46 + nameLength).toString()] = data.toString();
    at += 46 + nameLength;
  }
  expect(at).toBe(end);
  return files;
}

const sheetOf = (...rows: WorkbookCell[][]) =>
  unzip(buildWorkbook({ name: 'People', header: ['Name', 'Seen'], widths: [20, 18], rows }))['xl/worksheets/sheet1.xml'];

describe('buildWorkbook', () => {
  it('packs the parts Excel needs', () => {
    const files = unzip(buildWorkbook({ name: 'A & B', header: ['Name'], widths: [20], rows: [] }));

    expect(Object.keys(files).sort()).toEqual([
      '[Content_Types].xml', '_rels/.rels', 'xl/_rels/workbook.xml.rels', 'xl/styles.xml', 'xl/workbook.xml', 'xl/worksheets/sheet1.xml',
    ]);
    expect(files['xl/workbook.xml']).toContain('<sheet name="A &amp; B"');
  });

  it('keeps text as text: other alphabets, markup, and what Excel would run as a formula', () => {
    const sheet = sheetOf(['محمد', '=HYPERLINK("http://x")'], ['a <b> & c', '+1']);

    expect(sheet).toContain('<is><t xml:space="preserve">محمد</t></is>');
    expect(sheet).toContain('<c t="inlineStr"><is><t xml:space="preserve">=HYPERLINK(&quot;http://x&quot;)</t></is></c>');
    expect(sheet).toContain('a &lt;b&gt; &amp; c');
    expect(sheet).not.toContain('<f>');
  });

  it('drops characters that would make Excel refuse the file', () => {
    expect(sheetOf(['a\u0000b\u001Fc\uFFFFd\te'])).toContain('>abcd\te<');
  });

  it('writes a date as the day number of this computer\'s clock', () => {
    // 2026-12-29 12:00 is day 46385.5 in Excel.
    expect(sheetOf([new Date(2026, 11, 29, 12, 0)])).toContain('<c s="1"><v>46385.5</v></c>');
  });
});
