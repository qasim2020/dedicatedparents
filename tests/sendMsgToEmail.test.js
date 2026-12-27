import { jest } from '@jest/globals';
import request from 'supertest';
import nodemailer from 'nodemailer';
import { app } from '../dedicated_parents.js';
import Settings from '../models/settings.js';
import Themes from '../models/themes.js';
import Subscribers from '../models/subscribers.js';
import Newsletters from '../models/newsletters.js';
import Logs from '../models/logs.js';

// Mail and database calls are mocked: nothing is sent or stored.
const lean = (value) => ({ lean: async () => value });
let sendMail;
let createTransport;
const originalEnv = { ...process.env };

beforeEach(() => {
  process.env.CONTACT_EMAIL = 'owner@example.com';
  process.env.EMAIL_HOST = 'smtp.example.com';
  process.env.EMAIL_PORT = '465';
  process.env.EMAIL_SSL = 'false';
  process.env.EMAIL_USER = 'site@example.com';
  process.env.EMAIL_PASSWORD = 'test-password';
  process.env.DOMAIN_URL = 'https://example.com';
  sendMail = jest.fn().mockResolvedValue({ accepted: ['ok'] });
  createTransport = jest.spyOn(nodemailer, 'createTransport').mockReturnValue({ sendMail });
  jest.spyOn(Themes, 'findOne').mockReturnValue(lean(null));
  jest.spyOn(Settings, 'findOne').mockReturnValue(lean(null));
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
  process.env = { ...originalEnv };
});

describe('POST /sendMsgToEmail', () => {
  const form = { firstName: 'Sara', lastName: 'Khan', email: 'sara@example.com', message: 'Hi <b>there</b>' };

  it('returns 404 when required fields are missing', async () => {
    const response = await request(app).post('/sendMsgToEmail').send({ firstName: 'Sara' });
    expect(response.status).toBe(404);
    expect(response.text).toBe('Required fields are missing.');
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('rejects the old free-form payload', async () => {
    const response = await request(app).post('/sendMsgToEmail')
      .send({ msgText: 'spam', toEmail: 'victim@example.com', msgSubject: 'spam' });
    expect(response.status).toBe(404);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('does not set a reply address that is not one plain email', async () => {
    const response = await request(app).post('/sendMsgToEmail').send({ ...form, email: 'a@example.com, b@example.com' });
    expect(response.status).toBe(200);
    expect(sendMail.mock.calls[0][0].replyTo).toBeUndefined();
  });

  it('goes to each address in the admin settings, and works when one of them fails', async () => {
    Settings.findOne.mockReturnValue(lean({ ticketEmails: ['a@example.com', 'B@example.com', 'b@example.com', 'not an email'] }));
    sendMail.mockImplementation(async ({ to }) => { if (to === 'a@example.com') throw new Error('refused'); });
    const response = await request(app).post('/sendMsgToEmail').send(form);
    expect(response.status).toBe(200);
    expect(sendMail.mock.calls.map(([mail]) => mail.to)).toEqual(['a@example.com', 'b@example.com']);
  });

  it('ignores any recipient or subject in the request and escapes HTML', async () => {
    const response = await request(app).post('/sendMsgToEmail')
      .send({ ...form, toEmail: 'victim@example.com', msgSubject: 'spam', msgText: 'spam' });
    expect(response.status).toBe(200);
    const mail = sendMail.mock.calls[0][0];
    expect(mail.to).toBe('owner@example.com');
    expect(mail.subject).toBe('New message from Sara Khan');
    expect(mail.replyTo).toBe('sara@example.com');
    expect(mail.html).toContain('Hi &lt;b&gt;there&lt;/b&gt;');
    expect(mail.html).not.toContain('spam');
  });

  it('always uses SSL on port 465', async () => {
    await request(app).post('/sendMsgToEmail').send(form);
    expect(createTransport.mock.calls[0][0]).toMatchObject({ port: 465, secure: true });
  });
});

describe('POST /subscribe', () => {
  const person = { firstName: 'Sara', lastName: 'Khan' };

  beforeEach(() => {
    jest.spyOn(Subscribers, 'findOne').mockReturnValue(lean(null));
    jest.spyOn(Subscribers, 'findOneAndUpdate').mockImplementation(async (q, d) => ({ ...d, _id: 'abc123' }));
    jest.spyOn(Newsletters, 'findOne').mockReturnValue(lean({
      subject: 'Verify Email',
      body: '<a href="{{data.env}}/verifyEmail/n?email={{data.email}}&amp;uniqueCode={{data._id}}">Verify</a>',
    }));
    jest.spyOn(Logs, 'create').mockResolvedValue({});
  });

  it.each(['sara+news@example.com', 'sara@school.info', ' sara@family.online '])('accepts %s', async (email) => {
    const response = await request(app).post('/subscribe').type('form').send({ ...person, email });
    expect(response.status).toBe(200);
    const mail = sendMail.mock.calls[0][0];
    expect(mail.to).toBe(email.trim());
    expect(mail.html).toContain('uniqueCode=abc123');
  });

  it('rejects an invalid address without saving it', async () => {
    const response = await request(app).post('/subscribe').type('form').send({ ...person, email: 'nope' });
    expect(response.status).toBe(400);
    expect(Subscribers.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('reports an error when the verification email cannot be sent', async () => {
    sendMail.mockRejectedValue(new Error('Connection closed'));
    const response = await request(app).post('/subscribe').type('form').send({ ...person, email: 'sara@example.com' });
    expect(response.status).toBe(500);
    expect(response.text).toContain("couldn't send your verification email");
  });

  it('verifies "+" addresses from an unencoded link', async () => {
    await request(app).get('/verifyEmail/n?email=sara+news@example.com&uniqueCode=abc123');
    expect(Subscribers.findOneAndUpdate.mock.calls[0][0]).toMatchObject({ email: 'sara+news@example.com', _id: 'abc123' });
  });

  it('tells the owner once a subscriber confirms, not before', async () => {
    const notices = () => sendMail.mock.calls.filter(([mail]) => mail.to === 'owner@example.com');
    await request(app).post('/subscribe').type('form').send({ ...person, email: 'sara@example.com' });
    expect(notices()).toHaveLength(0);
    Subscribers.findOneAndUpdate.mockResolvedValue({ ...person, email: 'sara@example.com' });
    await request(app).get('/verifyEmail/n?email=sara@example.com&uniqueCode=abc123');
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(notices()).toHaveLength(1);
    expect(notices()[0][0].subject).toBe('New newsletter subscriber: Sara Khan');
    Subscribers.findOneAndUpdate.mockResolvedValue(null);
    await request(app).get('/verifyEmail/n?email=sara@example.com&uniqueCode=abc123');
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(notices()).toHaveLength(1);
  });
});
