import { safeReturnUrl } from './login-page';

describe('safeReturnUrl', () => {
  it('ignores external and protocol-relative URLs', () => {
    expect(safeReturnUrl('https://evil.example', 'CLIENTE')).toBeNull();
    expect(safeReturnUrl('//evil.example/path', 'ADMIN')).toBeNull();
  });

  it('ignores a URL outside the signed-in role area', () => {
    expect(safeReturnUrl('/admin/fonts', 'CLIENTE')).toBeNull();
    expect(safeReturnUrl('/fuentes', 'ADMIN')).toBeNull();
  });

  it('keeps an internal URL allowed for the role', () => {
    expect(safeReturnUrl('/admin/fuentes?tab=all', 'ADMIN')).toBe('/admin/fuentes?tab=all');
    expect(safeReturnUrl('/fuentes', 'CLIENTE')).toBe('/fuentes');
  });
});
