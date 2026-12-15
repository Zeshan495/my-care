// nutrition.js — general, mainstream prenatal nutrition guidance.

export const QUICK_FOODS = [
  'Oatmeal', 'Eggs (well-cooked)', 'Yogurt', 'Milk', 'Banana', 'Apple', 'Orange', 'Berries',
  'Dates', 'Spinach', 'Salad', 'Dal / lentils', 'Beans', 'Brown rice', 'Whole-wheat roti',
  'Wholegrain bread', 'Chicken (well-cooked)', 'Salmon', 'Paneer', 'Tofu', 'Nuts', 'Avocado',
  'Sweet potato', 'Vegetable soup', 'Broccoli', 'Cheese (pasteurized)', 'Hummus', 'Smoothie',
];

export const MEALS = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'dinner', label: 'Dinner' },
  { key: 'snacks', label: 'Snacks' },
];

const ENJOY_ALL = [
  { name: 'Leafy greens', why: 'Spinach, kale and broccoli give folate, iron and fibre.' },
  { name: 'Lentils, beans & chickpeas', why: 'Plant protein, iron, folate and fibre in one bowl.' },
  { name: 'Eggs — cooked until firm', why: 'Protein and choline for baby’s brain development.' },
  { name: 'Pasteurized dairy', why: 'Milk, yogurt and cheese give calcium for growing bones.' },
  { name: 'Citrus & berries', why: 'Vitamin C helps your body absorb iron.' },
  { name: 'Whole grains', why: 'Oats, brown rice and wholegrain roti keep energy steady.' },
  { name: 'Lean meat & poultry, well cooked', why: 'Iron and protein to support your extra blood volume.' },
  { name: 'Low-mercury fish', why: 'Salmon, sardines and trout give omega-3s (about 2–3 servings a week).' },
  { name: 'Nuts & seeds', why: 'Healthy fats, protein and minerals for snacking.' },
  { name: 'Water', why: 'Supports your increased blood volume and helps prevent constipation.' },
];

const LIMIT_ALL = [
  { name: 'Alcohol', why: 'No amount is known to be safe in pregnancy — best avoided completely.' },
  { name: 'Too much caffeine', why: 'Commonly advised to stay under 200 mg a day (roughly one mug of coffee). Tea, cola and chocolate count too.' },
  { name: 'High-mercury fish', why: 'Shark, swordfish, king mackerel, marlin, tilefish and bigeye tuna.' },
  { name: 'Raw or undercooked meat & seafood', why: 'Including rare steak and raw sushi — cook until steaming hot.' },
  { name: 'Raw or runny eggs', why: 'Unless they are pasteurized; watch homemade mayo and desserts.' },
  { name: 'Unpasteurized milk, cheese & juice', why: 'Can carry listeria. Check labels on soft cheeses like brie, feta and queso fresco.' },
  { name: 'Cold deli meats & hot dogs', why: 'Only eat them heated until steaming hot.' },
  { name: 'Raw sprouts & unwashed produce', why: 'Wash fruit and vegetables well; skip raw sprouts.' },
  { name: 'Liver & high-dose vitamin A', why: 'Very high vitamin A can be harmful — check supplements with your doctor.' },
  { name: 'Herbal remedies & supplements', why: 'Only take what your doctor or midwife has approved.' },
];

export const TRIMESTER_FOCUS = {
  1: {
    title: 'First trimester focus',
    enjoy: [
      { name: 'Folate-rich foods', why: 'Fortified cereals, leafy greens and beans support early neural tube development (alongside your folic acid supplement).' },
      { name: 'Ginger & bland snacks', why: 'Ginger tea, crackers and toast may help settle nausea.' },
      { name: 'Small, frequent meals', why: 'Keeping something in your stomach can ease queasiness.' },
      { name: 'Vitamin B6 foods', why: 'Bananas, potatoes and whole grains — B6 may help with nausea.' },
    ],
    limit: [
      { name: 'Greasy or strong-smelling foods', why: 'They can trigger nausea — go gentle.' },
      { name: 'Skipping meals', why: 'An empty stomach often makes nausea worse.' },
    ],
  },
  2: {
    title: 'Second trimester focus',
    enjoy: [
      { name: 'Iron + vitamin C pairs', why: 'Lentils with tomatoes, spinach with lemon — your blood volume is rising.' },
      { name: 'Calcium sources', why: 'Dairy, fortified plant milks, tofu and almonds for baby’s bones.' },
      { name: 'Protein at every meal', why: 'Eggs, dal, fish, chicken, paneer or tofu support rapid growth.' },
      { name: 'High-fibre foods', why: 'Fruit, vegetables and whole grains help with constipation.' },
    ],
    limit: [
      { name: 'Very salty processed foods', why: 'Can add to swelling — choose fresh foods where you can.' },
      { name: '“Eating for two” portions', why: 'You only need a little extra — roughly a healthy snack more each day.' },
    ],
  },
  3: {
    title: 'Third trimester focus',
    enjoy: [
      { name: 'Omega-3 (DHA)', why: 'Low-mercury fish, walnuts and chia support baby’s brain and eyes.' },
      { name: 'Fibre & fluids', why: 'Help prevent constipation and haemorrhoids.' },
      { name: 'Smaller, frequent meals', why: 'Easier when baby is pressing on your stomach.' },
      { name: 'Protein & iron', why: 'Baby is gaining weight fast and storing iron for after birth.' },
    ],
    limit: [
      { name: 'Spicy, fatty or late heavy meals', why: 'Common heartburn triggers — try eating earlier in the evening.' },
      { name: 'Lots of sugary drinks', why: 'Choose water, milk or fruit-infused water instead.' },
    ],
  },
};

export function nutritionFor(trimester) {
  const t = TRIMESTER_FOCUS[trimester] || TRIMESTER_FOCUS[1];
  return { title: t.title, enjoy: [...t.enjoy, ...ENJOY_ALL], limit: [...LIMIT_ALL, ...t.limit] };
}
