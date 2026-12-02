import assert from "node:assert/strict";
import test from "node:test";

import { generateTemporaryPassword } from "./temporaryPassword";

const UPPERCASE = /[ABCDEFGHJKLMNPQRSTUVWXYZ]/;
const LOWERCASE = /[abcdefghjkmnpqrstuvwxyz]/;
const NUMBER = /[23456789]/;
const SYMBOL = /[!@#$%_\-+]/;
const ALLOWED = /^[ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%_\-+]+$/;

test("genera contraseñas temporales de 16 caracteres y con todos los grupos requeridos", () => {
  for (let index = 0; index < 100; index += 1) {
    const password = generateTemporaryPassword();

    assert.equal(password.length, 16);
    assert.match(password, UPPERCASE);
    assert.match(password, LOWERCASE);
    assert.match(password, NUMBER);
    assert.match(password, SYMBOL);
    assert.match(password, ALLOWED);
  }
});
