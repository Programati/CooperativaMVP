import { randomInt } from "node:crypto";

const CHARACTER_GROUPS = [
  "ABCDEFGHJKLMNPQRSTUVWXYZ",
  "abcdefghjkmnpqrstuvwxyz",
  "23456789",
  "!@#$%_-+",
] as const;

const ALL_CHARACTERS = CHARACTER_GROUPS.join("");
const PASSWORD_LENGTH = 16;

export function generateTemporaryPassword(): string {
  const characters = CHARACTER_GROUPS.map(
    (group) => group[randomInt(group.length)],
  );

  while (characters.length < PASSWORD_LENGTH) {
    characters.push(ALL_CHARACTERS[randomInt(ALL_CHARACTERS.length)]);
  }

  for (let index = characters.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(index + 1);
    [characters[index], characters[swapIndex]] = [
      characters[swapIndex],
      characters[index],
    ];
  }

  return characters.join("");
}
