import { buildWorkbook, type WorkbookSheet } from '@mcp-dc/common';
import { userListWorkbook } from '../../tools/user-list-file.js';

jest.mock('@mcp-dc/common', () => ({ ...jest.requireActual('@mcp-dc/common'), buildWorkbook: jest.fn(() => Buffer.from('')) }));

const sheet = () => (buildWorkbook as jest.Mock).mock.calls.at(-1)?.[0] as WorkbookSheet;

describe('userListWorkbook', () => {
  it('has a row a user with the last sign-in as a date, or why there is none', () => {
    userListWorkbook([
      { name: 'ali', displayName: 'Ali A', emailAddress: 'ali@example.com', active: true, lastLogin: '2026-12-08T07:55:26.000Z' },
      { name: 'dan', active: false, lastLogin: null },
      { name: 'fay', active: true },
    ], true);

    expect(sheet().header).toEqual(['Name', 'Username', 'Email', 'Active', expect.stringMatching(/^Last sign-in \(.+\)$/)]);
    expect(sheet().rows).toEqual([
      ['Ali A', 'ali', 'ali@example.com', 'Yes', new Date('2026-12-08T07:55:26.000Z')],
      ['', 'dan', '', 'No', 'Never'],
      ['', 'fay', '', 'Yes', 'Not read'],
    ]);
  });

  it('leaves the sign-in column out when it wasn\'t asked for', () => {
    userListWorkbook([{ name: 'ali', active: true }], false);

    expect(sheet().header).toEqual(['Name', 'Username', 'Email', 'Active']);
    expect(sheet().rows).toEqual([['', 'ali', '', 'Yes']]);
    expect(sheet().widths).toHaveLength(4);
  });
});
