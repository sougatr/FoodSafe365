import assert from 'assert';
import { parseIdentifier, maskIdentifier, generateCode, storeLoginOtp, checkLoginOtp } from '../lib/login-otp';

async function main() {
  process.env.SESSION_SECRET = 'testsecret1234567890testsecret12';
  delete process.env.DATABASE_URL;

  // Identifier parsing
  assert.deepStrictEqual(parseIdentifier('98765 43210'), { channel: 'sms', value: '9876543210' });
  assert.deepStrictEqual(parseIdentifier('+91 98765-43210'), { channel: 'sms', value: '9876543210' });
  assert.deepStrictEqual(parseIdentifier('09876543210'), { channel: 'sms', value: '9876543210' });
  assert.deepStrictEqual(parseIdentifier(' Owner@Cafe.IN '), { channel: 'email', value: 'owner@cafe.in' });
  assert.strictEqual(parseIdentifier('12345'), null);
  assert.strictEqual(parseIdentifier('5876543210'), null); // Indian mobiles start 6-9
  assert.strictEqual(parseIdentifier('not an id'), null);
  assert.strictEqual(parseIdentifier(undefined as any), null);
  assert.ok(!maskIdentifier(parseIdentifier('9876543210')!).includes('7654'));

  // Codes are 6 digits
  for (let i = 0; i < 50; i++) assert.match(generateCode(), /^\d{6}$/);

  // Happy path, single use
  const id = parseIdentifier('9876543210')!;
  await storeLoginOtp(id, '123456');
  assert.deepStrictEqual(await checkLoginOtp(id, '123456'), { ok: true });
  assert.strictEqual((await checkLoginOtp(id, '123456')).ok, false, 'code must be single use');

  // The old master code 1234 and wrong codes never work
  await storeLoginOtp(id, '654321');
  assert.strictEqual((await checkLoginOtp(id, '1234')).ok, false);
  assert.strictEqual((await checkLoginOtp(id, '000000')).ok, false);

  // A new code invalidates the earlier one
  await storeLoginOtp(id, '111111');
  await storeLoginOtp(id, '222222');
  assert.strictEqual((await checkLoginOtp(id, '111111')).ok, false);

  // Lock after too many wrong attempts, even if the right code is then given
  const id2 = parseIdentifier('you@example.com')!;
  await storeLoginOtp(id2, '333333');
  for (let i = 0; i < 5; i++) await checkLoginOtp(id2, '999999');
  const locked = await checkLoginOtp(id2, '333333');
  assert.strictEqual(locked.ok, false);

  // Code for one identifier does not work for another
  const id3 = parseIdentifier('9123456789')!;
  await storeLoginOtp(id3, '444444');
  assert.strictEqual((await checkLoginOtp(id, '444444')).ok, false);

  // No secret key left in source
  const fs = await import('fs');
  const sms = fs.readFileSync('lib/sms-service.ts', 'utf8');
  assert.ok(!/FAST2SMS_API_KEY\s*\|\|\s*'[A-Za-z0-9]{20,}'/.test(sms), 'SMS key must not be hard-coded');

  console.log('login-otp: all assertions passed');
}
main().catch(e => { console.error(e); process.exit(1); });
