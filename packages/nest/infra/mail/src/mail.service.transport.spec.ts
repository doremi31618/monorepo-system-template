import type * as Nodemailer from 'nodemailer';
import type { MailService as MailServiceType } from './mail.service.js';

type SentMessage = { envelope: { from: string; to: string[] }; raw: string };

// Real nodemailer parses addresses and builds the envelope and MIME message; only
// the SMTP socket is replaced by a capturing transport, so no mail leaves the host.
const realNodemailer = jest.requireActual<typeof Nodemailer>('nodemailer');
const rejectedRecipient = 'rejected@example.com';
const smtpOptions: unknown[] = [];
const sent: SentMessage[] = [];
const createTransport = (options: unknown) => {
	smtpOptions.push(options);
	return realNodemailer.createTransport({
		name: 'capture',
		version: '1',
		send(mail, callback) {
			mail.message.build((error, raw) => {
				if (error) return callback(error, undefined);
				if (mail.message.getEnvelope().to.includes(rejectedRecipient)) {
					return callback(new Error('550 mailbox unavailable'), undefined);
				}
				sent.push({ envelope: mail.message.getEnvelope() as SentMessage['envelope'], raw: raw.toString('utf8').replace(/\r\n/g, '\n') });
				callback(null, { envelope: mail.message.getEnvelope(), messageId: mail.message.messageId() });
			});
		}
	});
};
// apps/api/jest.setup.ts exposes @jest/globals' `jest`; @types/jest lacks its ESM mock API.
const esmJest = jest as typeof jest & { unstable_mockModule: (name: string, factory: () => unknown) => void };
esmJest.unstable_mockModule('nodemailer', () => ({
	...realNodemailer,
	createTransport,
	default: { ...realNodemailer, createTransport }
}));

const config = {
	host: 'smtp.example.com',
	port: 465,
	user: 'test-user',
	pass: 'test-password',
	from: 'no-reply@example.com'
};
const resetLink = 'https://app.example.com/auth/reset?token=abc123';

function decodeQuotedPrintable(raw: string) {
	return raw
		.replace(/=\r?\n/g, '')
		.replace(/=([0-9A-F]{2})/g, (_match, hex: string) => String.fromCharCode(parseInt(hex, 16)));
}

describe('MailService reset password transport contract', () => {
	let MailService: typeof MailServiceType;
	let mailLogs: Record<string, unknown>[];
	let service: MailServiceType;

	beforeAll(async () => {
		({ MailService } = await import('./mail.service.js'));
	});

	beforeEach(() => {
		smtpOptions.length = 0;
		sent.length = 0;
		mailLogs = [];
		const db = {
			insert: () => ({
				values: async (row: Record<string, unknown>) => {
					mailLogs.push(row);
				}
			})
		};
		service = new MailService(config as never, db as never);
	});

	it('creates an implicit-TLS SMTP transport from the mail config', () => {
		expect(smtpOptions).toEqual([
			{
				host: 'smtp.example.com',
				port: 465,
				secure: true,
				auth: { user: 'test-user', pass: 'test-password' }
			}
		]);
	});

	it('sends the reset link to the user with the configured envelope and logs it as sent', async () => {
		await service.sendResetPasswordEmail('user@example.com', resetLink);

		expect(sent).toHaveLength(1);
		expect(sent[0].envelope).toEqual({ from: 'no-reply@example.com', to: ['user@example.com'] });
		const mime = sent[0].raw;
		expect(mime).toMatch(/^From: no-reply@example\.com$/m);
		expect(mime).toMatch(/^To: user@example\.com$/m);
		expect(mime).toMatch(/^Subject: Reset your password$/m);
		expect(mime).toMatch(/^Content-Type: text\/html; charset=utf-8$/m);
		expect(decodeQuotedPrintable(mime)).toContain(`<a href="${resetLink}">${resetLink}</a>`);

		expect(mailLogs).toHaveLength(1);
		expect(mailLogs[0]).toMatchObject({
			mailFrom: 'no-reply@example.com',
			mailTo: 'user@example.com',
			cc: undefined,
			subject: 'Reset your password',
			status: 'sent'
		});
		expect(mailLogs[0].content).toContain(`<a href="${resetLink}">${resetLink}</a>`);
	});

	it('parses a pathological recipient without stalling and derives no envelope recipient', async () => {
		// GHSA-v53p-9fqp-m79j shape: long whitespace-free run with no usable "@".
		const recipient = '[x]'.repeat(40000);
		const started = Date.now();

		await service.sendResetPasswordEmail(recipient, resetLink);

		expect(Date.now() - started).toBeLessThan(2000);
		expect(sent).toHaveLength(1);
		expect(sent[0].envelope.to).toEqual([]);
	}, 60_000);

	it('rethrows a transport failure and logs the attempt as failed', async () => {
		await expect(service.sendResetPasswordEmail(rejectedRecipient, resetLink)).rejects.toThrow(
			'550 mailbox unavailable'
		);

		expect(sent).toEqual([]);
		expect(mailLogs).toEqual([
			expect.objectContaining({ mailTo: rejectedRecipient, subject: 'Reset your password', status: 'failed' })
		]);
	});
});
