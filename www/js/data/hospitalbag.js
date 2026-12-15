// hospitalbag.js — default hospital bag checklist.

export const BAG = [
  { cat: 'For you', items: [
    'ID, insurance & hospital papers', 'Birth plan / medical notes', 'Comfortable nightgown or loose clothes',
    'Dressing gown & slippers', 'Warm socks', 'Nursing bras', 'Maternity pads', 'Comfortable, high-waist underwear',
    'Toiletries & toothbrush', 'Lip balm', 'Hair ties', 'Phone charger (long cable)', 'Snacks & a water bottle',
    'Glasses / contact lenses', 'Loose going-home outfit',
  ] },
  { cat: 'For baby', items: [
    'Newborn nappies / diapers', 'Gentle wipes or cotton pads', '2–3 bodysuits', '2–3 sleepsuits',
    'Soft hat', 'Socks & scratch mittens', 'Swaddle or blanket', 'Going-home outfit', 'Car seat installed',
  ] },
  { cat: 'For your partner', items: [
    'Change of clothes', 'Toiletries', 'Snacks & drinks', 'Phone charger', 'Some cash / cards', 'A pillow',
  ] },
];

export function bagItemId(cat, label) {
  return (cat + '_' + label).toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 60);
}
