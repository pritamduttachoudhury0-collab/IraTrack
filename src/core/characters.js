/**
 * ELYSIUM — Fixed Selectable Player Characters
 * Strictly two characters matching the supplied visual authority reference.
 * Zero clothing, hair, armor, or appearance customization is permitted.
 */
export const FIXED_CHARACTERS = Object.freeze({
  male: Object.freeze({
    id: 'male',
    name: 'Kael',
    title: 'Male Celestial Warrior',
    role: 'Celestial Guard',
    portrait: './textures/portrait_male.jpg',
    height: 1.92,
    description:
      'Sworn sentinel of Heaven in fixed white, navy, and gold ceremonial longcoat with blessed steel.'
  }),
  female: Object.freeze({
    id: 'female',
    name: 'Lyra',
    title: 'Female Celestial Warrior',
    role: 'Celestial Guard',
    portrait: './textures/portrait_female.jpg',
    height: 1.84,
    description:
      'Graceful guardian of Heaven in fixed white-and-gold split celestial coat, royal-blue gem, and blessed blade.'
  })
});

export function getCharacterDef(id) {
  return id === 'female' ? FIXED_CHARACTERS.female : FIXED_CHARACTERS.male;
}

export const CHARACTER_IDS = Object.freeze(['male', 'female']);
