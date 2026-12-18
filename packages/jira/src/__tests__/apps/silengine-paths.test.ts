import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { isInTree } from '../../apps/silengine/paths.js';
import {
  calls, CHILDREN, children, CONTENT, HOME, keysAsked, mockedRequest, ROOTS, routeRequests, SCRIPT, setup,
} from './silengine-fixtures.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

describe('SIL Engine paths', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('keeps a file read to the tree, refusing a path outside it before the app is asked for it', async () => {
    routeRequests({ [CHILDREN]: ROOTS, [CONTENT]: { text: SCRIPT } });
    const read = (path: string) => setup().callJson('silengine_getScriptFile', { tree: 'kepler.home', path });

    for (const path of [
      '/etc/passwd', '/var/atlassian/application-data/jira/dbconfig.xml', `${HOME}-evil/a.sil`, `${HOME}evil`,
      'silprograms/a.sil', 'C:\\SIL\\a.sil',
    ]) {
      expect((await read(path)).error).toBe(
        `Path ${path} is not in the SIL Manager tree kepler.home. List the tree with silengine_listScriptFiles.`,
      );
    }
    expect(calls(CONTENT)).toHaveLength(0);
    expect(keysAsked(CHILDREN).every((key) => key === undefined)).toBe(true);

    mockedRequest.mockClear();
    for (const path of [
      `${HOME}/../dbconfig.xml`, `${HOME}/listeners/../../../dbconfig.xml`, `${HOME}\\..\\..\\dbconfig.xml`,
      `${HOME}/./a.sil`, `${HOME}/a.sil\0`, `${HOME}/C:/a.sil`,
    ]) {
      expect((await read(path)).error).toContain('is not in the SIL Manager tree kepler.home');
    }
    expect(mockedRequest).not.toHaveBeenCalled();

    expect((await read(`${HOME}/listeners/on-create.sil`)).data.text).toBe(SCRIPT);
    expect(keysAsked(CONTENT)).toEqual([`${HOME}/listeners/on-create.sil`]);
  });

  it('refuses every path in a tree the app lists no top directory for, and a directory outside the tree', async () => {
    routeRequests({ [CHILDREN]: children([], []), [CONTENT]: { text: SCRIPT } });
    expect((await setup().callJson('silengine_getScriptFile', { tree: 'sil.scripts', path: `${HOME}/a.sil` })).error)
      .toContain(`Path ${HOME}/a.sil is not in the SIL Manager tree sil.scripts`);

    routeRequests({ [CHILDREN]: children([], null), [CONTENT]: { text: SCRIPT } });
    expect((await setup().callJson('silengine_listScriptFiles', { tree: 'nope', directory: HOME })).error)
      .toContain(`Path ${HOME} is not in the SIL Manager tree nope`);

    routeRequests({ [CHILDREN]: children([]) });
    expect((await setup().callJson('silengine_listScriptFiles', { tree: 'kepler.home', directory: '/etc' })).error)
      .toContain('Path /etc is not in the SIL Manager tree kepler.home');
    expect(calls(CONTENT)).toHaveLength(0);
    expect(keysAsked(CHILDREN).every((key) => key === undefined)).toBe(true);
  });

  it('compares paths a whole segment at a time on either separator, with the tree\'s own kind of root', () => {
    expect(isInTree(HOME, [HOME])).toBe(true);
    expect(isInTree(`${HOME}//listeners/`, [HOME])).toBe(true);
    expect(isInTree(`${HOME}-old/a.sil`, [HOME])).toBe(false);
    expect(isInTree('C:\\SIL\\lib\\a.incl', ['C:\\SIL'])).toBe(true);
    expect(isInTree('C:/SIL/lib/a.incl', ['C:\\SIL'])).toBe(true);
    expect(isInTree('D:\\SIL\\a.sil', ['C:\\SIL'])).toBe(false);
    expect(isInTree('C:\\SIL\\..\\Windows\\win.ini', ['C:\\SIL'])).toBe(false);
    expect(isInTree('\\\\server\\share\\sil\\a.sil', ['\\\\server\\share\\sil'])).toBe(true);
    expect(isInTree('scripts/a.sil', ['scripts'])).toBe(true);
    expect(isInTree('/scripts/a.sil', ['scripts'])).toBe(false);
    expect(isInTree('scripts/... /a.sil', ['scripts'])).toBe(false);
    expect(isInTree('/a.sil', ['/'])).toBe(false);
    expect(isInTree(`${HOME}/a.sil`, [undefined, `${HOME}/../x`])).toBe(false);
  });
});
