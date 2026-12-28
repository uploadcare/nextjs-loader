import { describe, expect, it } from 'vitest';
import { isCdnUrl } from '../utils/helpers.js';

describe('isCdnUrl', () => {
  it('should return true in cases when provided URL matches provided domain', () => {
    expect(
      isCdnUrl('https://ucarecdn.com/:uuid/:filename', 'ucarecdn.com')
    ).toBeTruthy();
    expect(isCdnUrl('http://ucarecdn.com/', 'ucarecdn.com')).toBeTruthy();
    expect(isCdnUrl('http://ucarecdn.com', 'ucarecdn.com')).toBeTruthy();
    expect(isCdnUrl('http://ucarecdn.com:8080', 'ucarecdn.com')).toBeTruthy();
    expect(
      isCdnUrl('http://custom.domain.com', 'custom.domain.com')
    ).toBeTruthy();
  });

  it("should return false in cases when provided URL doesn't matches provided domain", () => {
    expect(
      isCdnUrl('https://ucarecdn.com/:uuid/:filename', 'other.com')
    ).toBeFalsy();
    expect(isCdnUrl('http://custom.domain.com', 'ucarecdn.com')).toBeFalsy();
  });

  it('should return true for project subdomains on ucarecd.net whatever domain is provided', () => {
    expect(
      isCdnUrl('https://1s4oyld5dc.ucarecd.net/:uuid/', 'ucarecdn.com')
    ).toBeTruthy();
    expect(
      isCdnUrl('https://my-project.ucarecd.net/:uuid/', 'cdn.example.com')
    ).toBeTruthy();
    expect(
      isCdnUrl('https://1s4oyld5dc.s.ucarecd.net/:uuid/', 'ucarecdn.com')
    ).toBeTruthy();
  });

  it('should return false for domains that only look like ucarecd.net', () => {
    expect(isCdnUrl('https://notucarecd.net/', 'ucarecdn.com')).toBeFalsy();
    expect(
      isCdnUrl('https://my-project.ucarecd.net.example.com/', 'ucarecdn.com')
    ).toBeFalsy();
  });

  it('should throw a error if invalid URL provided', () => {
    expect(() => isCdnUrl('ucarecdn', 'ucarecdn.com')).toThrowError(
      /Invalid URL/
    );
    expect(() => isCdnUrl('//ucarecdn.com', 'ucarecdn.com')).toThrowError(
      /Invalid URL/
    );
  });
});
