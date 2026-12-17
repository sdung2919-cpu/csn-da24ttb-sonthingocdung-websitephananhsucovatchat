const bcrypt = require('bcryptjs');
const db = require('../config/db');

function readHidden(prompt) {
  return new Promise((resolve, reject) => {
    const input = process.stdin;
    if (!input.isTTY || typeof input.setRawMode !== 'function') {
      reject(new Error('Run this command from an interactive terminal.'));
      return;
    }

    let value = '';
    process.stdout.write(prompt);
    input.setRawMode(true);
    input.resume();

    function finish(error) {
      input.setRawMode(false);
      input.pause();
      input.removeListener('data', onData);
      process.stdout.write('\n');
      if (error) reject(error);
      else resolve(value);
    }

    function onData(chunk) {
      for (const character of chunk.toString()) {
        if (character === '\u0003') {
          finish(new Error('Operation cancelled.'));
          return;
        }
        if (character === '\r' || character === '\n') {
          finish();
          return;
        }
        if (character === '\u007f' || character === '\b') {
          value = value.slice(0, -1);
        } else if (character >= ' ') {
          value += character;
        }
      }
    }

    input.on('data', onData);
  });
}

async function main() {
  const userCode = String(process.argv[2] || '').trim();
  if (!userCode) {
    throw new Error('Usage: npm run admin:password -- <admin-user-code>');
  }

  const password = await readHidden('New admin password (minimum 6 characters): ');
  if (password.length < 6) {
    throw new Error('Admin passwords must contain at least 6 characters.');
  }
  const confirmation = await readHidden('Confirm new admin password: ');
  if (password !== confirmation) {
    throw new Error('The passwords do not match.');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const [result] = await db.query(
    "UPDATE users SET password = ?, status = 'active' WHERE user_code = ? AND role = 'admin'",
    [passwordHash, userCode]
  );
  if (result.affectedRows !== 1) {
    throw new Error('No matching admin account was found; no account was changed.');
  }

  console.log(`Admin account ${userCode} is active with a new password.`);
}

main()
  .catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => db.end());
