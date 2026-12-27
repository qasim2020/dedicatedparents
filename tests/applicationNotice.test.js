import { jest } from '@jest/globals';
import nodemailer from 'nodemailer';
import request from 'supertest';
import { app } from '../dedicated_parents.js';
import Members from '../models/members.js';
import Settings from '../models/settings.js';

const OWNER = 'owner@example.com';
const applicant = {
  name: 'Sara <b>Khan</b>',
  email: 'sara@example.com',
  phone: '+923001234567',
  password: 'Strong1!pass',
};

describe('new membership application notice', () => {
  const env = { ...process.env };
  let sendMail;
  let errorLog;

  beforeEach(() => {
    jest.restoreAllMocks();
    Object.assign(process.env, {
      EMAIL_HOST: 'smtp.test', EMAIL_USER: 'site@example.com', EMAIL_PASSWORD: 'x',
      CONTACT_EMAIL: OWNER, ADMIN_URL: 'https://admin.example.com/',
    });
    sendMail = jest.fn().mockResolvedValue({});
    jest.spyOn(nodemailer, 'createTransport').mockReturnValue({ sendMail });
    jest.spyOn(Members, 'findOne').mockResolvedValue(null);
    jest.spyOn(Members, 'create').mockResolvedValue({});
    jest.spyOn(Settings, 'findOne').mockReturnValue({ lean: async () => null });
    jest.spyOn(console, 'log').mockImplementation(() => {});
    errorLog = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterAll(() => { process.env = env; });

  const signup = (body = applicant) => request(app).post('/members/signup').send(body);
  const notices = () => sendMail.mock.calls.map(([mail]) => mail).filter((mail) => mail.to === OWNER);

  it('sends the escaped details and the admin link to the owner', async () => {
    expect((await signup()).status).toBe(201);
    expect(notices()).toHaveLength(1);
    const { html } = notices()[0];
    expect(html).toContain('Sara &lt;b&gt;Khan&lt;/b&gt;');
    expect(html).toContain('sara@example.com');
    expect(html).toContain('+923001234567');
    expect(html).toContain('href="https://admin.example.com/members"');
  });

  it('logs a failure without changing the applicant response', async () => {
    sendMail.mockImplementation(async ({ to }) => {
      if (to === OWNER) throw new Error('mail server down');
    });
    const res = await signup();
    expect(res.status).toBe(201);
    expect(res.body.message).toMatch(/Thank you for applying/);
    expect(errorLog.mock.calls.flat().join(' ')).toContain('mail server down');
  });

  it('does not make the applicant wait', async () => {
    sendMail.mockImplementation(({ to }) => (to === OWNER ? new Promise(() => {}) : Promise.resolve()));
    expect((await signup()).status).toBe(201);
  });

  it('is skipped without CONTACT_EMAIL and for a refused signup', async () => {
    expect((await signup({ ...applicant, phone: '' })).status).toBe(400);
    delete process.env.CONTACT_EMAIL;
    expect((await signup()).status).toBe(201);
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(sendMail.mock.calls[0][0].to).toBe('sara@example.com');
  });
});
