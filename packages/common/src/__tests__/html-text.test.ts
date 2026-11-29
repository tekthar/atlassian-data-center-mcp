import { htmlToPlainText } from '../html-text.js';

describe('htmlToPlainText', () => {
  it('keeps the text, drops tags, breaks at block tags and decodes entities once', () => {
    expect(htmlToPlainText('<p>Check the &lt;login&gt; page</p><p>Thanks &amp; regards</p>'))
      .toBe('Check the <login> page Thanks & regards');
    expect(htmlToPlainText('<b>Anna</b> commented on <a href="/browse/PROJ-12">PROJ-12</a>')).toBe('Anna commented on PROJ-12');
    expect(htmlToPlainText('&amp;lt;b&amp;gt;')).toBe('&lt;b&gt;');
  });

  it('keeps an unclosed tag as text and answers empty for nothing', () => {
    expect(htmlToPlainText('a < b')).toBe('a < b');
    expect(htmlToPlainText(undefined)).toBe('');
  });
});
