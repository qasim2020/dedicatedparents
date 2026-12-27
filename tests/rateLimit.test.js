import { jest } from '@jest/globals';
import request from 'supertest';
import { app } from '../dedicated_parents.js';
import { visitorKey } from '../middleware/rateLimit.js';
import Members from '../models/members.js';
import Settings from '../models/settings.js';
import Tickets from '../models/tickets.js';
import Comments from '../models/comments.js';
import { hashPassword } from '../services/memberAuthService.js';

const key = (remoteAddress, cfIp) => visitorKey({
  socket: { remoteAddress },
  headers: cfIp === undefined ? {} : { 'cf-connecting-ip': cfIp },
});

const post = (path, ip, body = {}) => request(app).post(path).set('CF-Connecting-IP', ip).send(body);

async function repeat(times, send) {
  const statuses = [];
  for (let i = 0; i < times; i += 1) statuses.push((await send(i)).status);
  return statuses;
}

describe('visitorKey', () => {
  it('uses the Cloudflare address for connections from this machine', () => {
    for (const local of ['127.0.0.1', '::1', '::ffff:127.0.0.1']) {
      expect(key(local, '203.0.113.5')).toBe('203.0.113.5');
    }
  });

  it('ignores the header on any other connection', () => {
    expect(key('198.51.100.7', '203.0.113.5')).toBe('198.51.100.7');
    expect(key('::ffff:198.51.100.7', '203.0.113.5')).toBe('198.51.100.7');
  });

  it('falls back to the socket address when the header is missing or not an address', () => {
    expect(key('127.0.0.1')).toBe('127.0.0.1');
    expect(key('127.0.0.1', 'random-1')).toBe('127.0.0.1');
    expect(key('127.0.0.1', '1.1.1.1, 2.2.2.2')).toBe('127.0.0.1');
  });

  it('counts an IPv6 network as one visitor', () => {
    const one = key('::1', '2001:db8:1:2::1');
    expect(key('::1', '2001:DB8:1:2:ffff::9')).toBe(one);
    expect(key('::1', '2001:db8:9:2::1')).not.toBe(one);
  });
});

describe('attempt limits', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('blocks repeated failed logins for that visitor only', async () => {
    jest.spyOn(Members, 'findOne').mockResolvedValue(null);
    const send = () => post('/members/login', '203.0.113.10', { email: 'a@b.com', password: 'x' });

    expect(await repeat(10, send)).toEqual(Array(10).fill(401));
    const blocked = await send();
    expect(blocked.status).toBe(429);
    expect(blocked.body.error).toMatch(/Too many attempts\. Please wait \d+ minutes?/);
    expect(blocked.headers['retry-after']).toBeDefined();

    const other = await post('/members/login', '203.0.113.11', { email: 'a@b.com', password: 'x' });
    expect(other.status).toBe(401);
  });

  it('never counts successful logins', async () => {
    const { salt, hash } = await hashPassword('Strong1!pass');
    jest.spyOn(Members, 'findOne').mockResolvedValue({
      _id: '507f1f77bcf86cd799439011', email: 'a@b.com', name: 'A', status: 'active',
      emailVerified: true, passwordSalt: salt, passwordHash: hash,
    });
    const send = () => post('/members/login', '203.0.113.12', { email: 'a@b.com', password: 'Strong1!pass' });
    expect(await repeat(13, send)).toEqual(Array(13).fill(200));
  });

  it('does not use up password emails on form mistakes', async () => {
    jest.spyOn(Members, 'findOne').mockResolvedValue(null);
    const ip = '203.0.113.13';
    expect(await repeat(8, () => post('/members/forgot-password', ip, { email: 'bad' }))).toEqual(Array(8).fill(400));
    const statuses = await repeat(6, () => post('/members/forgot-password', ip, { email: 'a@b.com' }));
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
  });

  it('counts the two contact form routes separately', async () => {
    jest.spyOn(Tickets, 'create').mockResolvedValue({ _id: '1' });
    jest.spyOn(Settings, 'findOne').mockReturnValue({ lean: async () => null });
    delete process.env.CONTACT_EMAIL; // sending fails, which still counts as a send
    const ip = '203.0.113.14';
    const form = { firstName: 'A', lastName: 'B', email: 'a@b.com', message: 'Hi', comment: 'Hi' };
    expect(await repeat(6, () => post('/createTicket', ip, form))).toEqual([200, 200, 200, 200, 200, 429]);
    expect(await repeat(6, () => post('/sendMsgToEmail', ip, form))).toEqual([500, 500, 500, 500, 500, 429]);
  });

  it('answers the comment form with plain text, as it shows the raw response', async () => {
    jest.spyOn(Comments, 'create').mockResolvedValue({ _id: '1', name: 'A', comment: 'Hi' });
    const send = () => post('/postComment', '203.0.113.15', { name: 'A' });
    await repeat(10, send);
    const blocked = await send();
    expect(blocked.status).toBe(429);
    expect(blocked.text).toMatch(/^Too many attempts\./);
  });
});
