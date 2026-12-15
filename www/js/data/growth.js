// growth.js — general, widely accepted pregnancy development information.
// Sizes and weights are approximate averages (crown–rump length until ~20 weeks,
// crown–heel length after). Every baby grows at their own pace.

export const FRUITS = {
  poppy: 'a poppy seed', sesame: 'a sesame seed', lentil: 'a lentil', blueberry: 'a blueberry',
  raspberry: 'a raspberry', cherry: 'a cherry', strawberry: 'a strawberry', lime: 'a lime',
  plum: 'a plum', lemon: 'a lemon', apple: 'an apple', avocado: 'an avocado', pear: 'a pear',
  pepper: 'a bell pepper', mango: 'a mango', banana: 'a banana', carrot: 'a carrot',
  papaya: 'a papaya', grapefruit: 'a grapefruit', corn: 'an ear of corn', cauliflower: 'a cauliflower',
  lettuce: 'a head of lettuce', eggplant: 'an eggplant', squash: 'a butternut squash', cabbage: 'a cabbage',
  coconut: 'a coconut', pineapple: 'a pineapple', cantaloupe: 'a cantaloupe', honeydew: 'a honeydew melon',
  watermelon: 'a small watermelon', pumpkin: 'a small pumpkin',
};

// [week, fruit, length, weight, highlight]
const W = [
  [1, null, '—', '—', 'Your pregnancy is counted from the first day of your last period. Baby hasn’t been conceived yet, but your body is already getting ready.'],
  [2, null, '—', '—', 'Ovulation usually happens around the end of this week — the time when conception can take place.'],
  [3, 'poppy', '0.1 mm', '—', 'Fertilization! The single new cell divides again and again as it travels toward the uterus.'],
  [4, 'poppy', '1 mm', '<1 g', 'The tiny ball of cells settles into the lining of the uterus, and the placenta begins to form.'],
  [5, 'sesame', '2 mm', '<1 g', 'The neural tube — which becomes the brain and spinal cord — is forming, and the heart is taking shape.'],
  [6, 'lentil', '4–6 mm', '<1 g', 'A tiny heart is beating and may be seen on an early ultrasound. Little buds for arms and legs appear.'],
  [7, 'blueberry', '1 cm', '<1 g', 'The brain is growing quickly. Arm and leg buds lengthen and the face begins to form.'],
  [8, 'raspberry', '1.6 cm', '1 g', 'Fingers and toes are starting to form, and baby makes tiny movements you can’t feel yet.'],
  [9, 'cherry', '2.3 cm', '2 g', 'The little tail-like structure has gone. Eyelids are forming and organs keep developing.'],
  [10, 'strawberry', '3.1 cm', '4 g', 'Baby is now called a fetus. All the vital organs are in place and beginning to work.'],
  [11, 'lime', '4.1 cm', '7 g', 'Fingers and toes have separated, and tiny tooth buds are forming beneath the gums.'],
  [12, 'plum', '5.4 cm', '14 g', 'Reflexes are developing — baby can open and close fingers and curl those tiny toes.'],
  [13, 'lemon', '7.4 cm', '23 g', 'Vocal cords are forming and fingerprints begin to develop. The last week of the first trimester!'],
  [14, 'lemon', '8.7 cm', '43 g', 'Baby can squint, frown and make little faces. Soft, fine hair called lanugo begins to grow.'],
  [15, 'apple', '10.1 cm', '70 g', 'Bones are hardening, and baby can sense light through closed eyelids.'],
  [16, 'avocado', '11.6 cm', '100 g', 'Muscles are getting stronger and the heart is pumping a lot of blood every day.'],
  [17, 'pear', '13 cm', '140 g', 'Fat begins to form under the skin, and soft cartilage keeps turning into bone.'],
  [18, 'pepper', '14.2 cm', '190 g', 'The ears are in position and hearing is developing — your heartbeat is a familiar sound.'],
  [19, 'mango', '15.3 cm', '240 g', 'A creamy protective coating called vernix begins to cover baby’s delicate skin.'],
  [20, 'banana', '25.6 cm', '300 g', 'Halfway there! From now on baby is measured head to heel. You may be feeling little flutters.'],
  [21, 'carrot', '26.7 cm', '360 g', 'Baby swallows amniotic fluid, practising for digestion. Movements feel stronger.'],
  [22, 'papaya', '27.8 cm', '430 g', 'Eyebrows and eyelids are formed, and the sense of touch is developing.'],
  [23, 'grapefruit', '28.9 cm', '500 g', 'Baby can hear louder sounds from outside — talk, read or sing to your little one.'],
  [24, 'corn', '30 cm', '600 g', 'The lungs are growing branches and cells that make surfactant, which will help breathing after birth.'],
  [25, 'cauliflower', '34.6 cm', '660 g', 'Baby is gaining fat, the skin is getting smoother, and hair may be growing.'],
  [26, 'lettuce', '35.6 cm', '760 g', 'The eyes are beginning to open. Baby may move in response to sounds.'],
  [27, 'cauliflower', '36.6 cm', '875 g', 'The brain is very active and baby has regular sleep and wake times. Last week of the second trimester.'],
  [28, 'eggplant', '37.6 cm', '1 kg', 'Welcome to the third trimester! Baby can blink and is gaining weight steadily.'],
  [29, 'squash', '38.6 cm', '1.15 kg', 'Muscles and lungs keep maturing, and the head grows to make room for the developing brain.'],
  [30, 'cabbage', '39.9 cm', '1.3 kg', 'The brain is forming its folds and grooves, and the eyes can follow light.'],
  [31, 'coconut', '41.1 cm', '1.5 kg', 'All five senses are working. Baby can turn the head from side to side.'],
  [32, 'squash', '42.4 cm', '1.7 kg', 'Fingernails and toenails have grown in, and practice breathing movements continue.'],
  [33, 'pineapple', '43.7 cm', '1.9 kg', 'Bones are hardening, though the skull stays soft and flexible for birth.'],
  [34, 'cantaloupe', '45 cm', '2.1 kg', 'The protective vernix thickens and the nervous system is maturing.'],
  [35, 'honeydew', '46.2 cm', '2.4 kg', 'The kidneys are fully developed and the liver can process some waste.'],
  [36, 'papaya', '47.4 cm', '2.6 kg', 'Most of the lanugo is shedding, and many babies settle head-down now.'],
  [37, 'lettuce', '48.6 cm', '2.9 kg', 'Early term! Baby is practising sucking, grasping and blinking.'],
  [38, 'pumpkin', '49.8 cm', '3.1 kg', 'Organs are ready for life outside, and baby keeps adding fat to stay warm.'],
  [39, 'watermelon', '50.7 cm', '3.3 kg', 'Full term. The brain is still growing fast and the lungs are almost fully mature.'],
  [40, 'watermelon', '51.2 cm', '3.5 kg', 'Due date week! Every baby arrives in their own time — many come within a week or two of this date.'],
];

export const WEEKS = {};
W.forEach(([week, fruit, length, weight, text]) => { WEEKS[week] = { week, fruit, length, weight, text }; });
export function weekInfo(w) { return WEEKS[Math.min(40, Math.max(1, w))]; }

export const MONTHS = [
  null,
  {
    month: 1, weeks: '1–4', fruit: 'poppy', length: 'about 1–2 mm', weight: 'under 1 g',
    title: 'A tiny beginning',
    developments: [
      'The fertilized egg divides into a little ball of cells as it travels to the uterus.',
      'Around week 4 it settles (implants) into the soft lining of the uterus.',
      'The placenta and amniotic sac start to form to nourish and protect baby.',
      'Your body begins making the pregnancy hormone hCG — the one pregnancy tests detect.',
    ],
    mom: ['A missed period', 'Light spotting (implantation) for some', 'Tender breasts', 'Tiredness'],
    tip: 'Take a daily prenatal vitamin with folic acid, and book your first appointment with your doctor or midwife.',
  },
  {
    month: 2, weeks: '5–8', fruit: 'raspberry', length: 'about 1.6 cm', weight: 'about 1 g',
    title: 'A heartbeat begins',
    developments: [
      'A tiny heart starts beating and can often be seen on an early ultrasound.',
      'The neural tube — the start of the brain and spinal cord — forms and closes.',
      'Arm and leg buds appear and grow; little fingers begin to form.',
      'Early facial features take shape: eyes, ears, nose and mouth.',
    ],
    mom: ['Nausea (any time of day)', 'Fatigue', 'Needing to pee more often', 'Food aversions or cravings', 'Mood swings'],
    tip: 'Small, frequent meals and plain snacks can ease nausea. Sip fluids through the day, and tell your doctor if you can’t keep anything down.',
  },
  {
    month: 3, weeks: '9–13', fruit: 'lemon', length: 'about 7.4 cm', weight: 'about 23 g',
    title: 'From embryo to fetus',
    developments: [
      'From around week 10, baby is called a fetus — all major organs have formed.',
      'Fingers and toes separate, and tiny nails begin to grow.',
      'Baby moves, stretches and even hiccups — still too small for you to feel.',
      'The kidneys begin to work, and the heartbeat may be heard with a Doppler.',
    ],
    mom: ['Nausea often begins to ease', 'Bloating', 'Visible veins', 'Energy slowly returning'],
    tip: 'Ask your doctor about first-trimester screening tests and which are right for you.',
  },
  {
    month: 4, weeks: '14–17', fruit: 'avocado', length: 'about 11–13 cm', weight: 'about 100–140 g',
    title: 'Little faces & first bones',
    developments: [
      'Baby can squint, frown and make tiny facial expressions.',
      'The skeleton is hardening as soft cartilage turns into bone.',
      'Fine, soft hair called lanugo begins to cover the body.',
      'The ears are developing and baby may start to hear muffled sounds.',
    ],
    mom: ['More energy', 'Less nausea for many', 'A little bump appearing', 'Stuffy nose', 'Round-ligament twinges'],
    tip: 'Start getting comfortable sleeping on your side, and enjoy gentle exercise like walking if your doctor agrees.',
  },
  {
    month: 5, weeks: '18–22', fruit: 'banana', length: 'about 25–28 cm', weight: 'about 300–430 g',
    title: 'Hello, flutters!',
    developments: [
      'Many moms feel the first flutters (“quickening”) between 16 and 22 weeks.',
      'A protective, creamy coating called vernix covers baby’s skin.',
      'Baby swallows, sucks and has regular times of sleep and activity.',
      'Eyebrows and hair begin to grow. Many have a detailed anatomy scan now.',
    ],
    mom: ['Feeling baby move', 'Backache', 'Leg cramps', 'Bigger appetite', 'Skin changes, like a dark line on the belly'],
    tip: 'Talk, read and sing to your baby — they are beginning to hear your voice.',
  },
  {
    month: 6, weeks: '23–27', fruit: 'cauliflower', length: 'about 29–37 cm', weight: 'about 500–875 g',
    title: 'Growing stronger',
    developments: [
      'The lungs are developing and begin making surfactant, which helps breathing later.',
      'The eyes begin to open, and baby responds to sound and touch.',
      'Unique fingerprints and footprints have formed.',
      'Baby is laying down fat and filling out.',
    ],
    mom: ['Stronger kicks', 'Practice (Braxton Hicks) tightenings', 'Heartburn', 'Swollen ankles'],
    tip: 'A glucose screening test is commonly done between 24 and 28 weeks — ask your doctor about yours.',
  },
  {
    month: 7, weeks: '28–31', fruit: 'eggplant', length: 'about 38–41 cm', weight: 'about 1–1.5 kg',
    title: 'Blinks & hiccups',
    developments: [
      'The eyes open and close, and baby can sense light.',
      'The brain is growing quickly and maturing.',
      'Baby practises breathing movements with the lungs.',
      'Rhythmic little jerks may be baby’s hiccups!',
    ],
    mom: ['Tiredness returning', 'Shortness of breath', 'Back pain', 'Trouble sleeping', 'More frequent check-ups'],
    tip: 'Get to know your baby’s usual movement pattern. If movements slow down or change, contact your doctor or maternity unit straight away.',
  },
  {
    month: 8, weeks: '32–35', fruit: 'pineapple', length: 'about 42–46 cm', weight: 'about 1.7–2.4 kg',
    title: 'Getting into position',
    developments: [
      'Bones are fully formed, but the skull stays soft and flexible for birth.',
      'Fingernails reach the fingertips.',
      'The lungs are nearly mature, and the soft lanugo hair starts to shed.',
      'Many babies turn head-down during these weeks.',
    ],
    mom: ['Pressure on the bladder', 'Heartburn', 'More Braxton Hicks', 'Possible leaking of early milk (colostrum)'],
    tip: 'Pack your hospital bag, plan your route to the hospital and talk through your birth preferences with your doctor.',
  },
  {
    month: 9, weeks: '36–40', fruit: 'watermelon', length: 'about 47–51 cm', weight: 'about 2.6–3.5 kg',
    title: 'Ready to meet you',
    developments: [
      'From 37 weeks baby is considered term, and most settle head-down.',
      'Baby may “drop” lower into the pelvis to get ready for birth.',
      'The lungs mature and baby keeps building fat to stay warm.',
      'Baby practises sucking, grasping and blinking — skills for day one.',
    ],
    mom: ['Easier breathing after baby drops', 'More pelvic pressure', 'Frequent trips to the loo', 'A nesting urge'],
    tip: 'Know the signs of labour — regular contractions that get closer, your waters breaking, or a bloody show — and call your hospital. Seek help at once for reduced movements, bleeding or severe headache.',
  },
];

export const DOCTOR_NOTE = 'General information — always follow your doctor’s advice.';
