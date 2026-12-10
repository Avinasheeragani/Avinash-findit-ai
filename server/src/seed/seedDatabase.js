import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'url';
import { connectDatabase } from '../config/database.js';
import { env } from '../config/environment.js';
import { repos } from '../models/index.js';
import { scoreItemPair, upsertMatchRecord } from '../services/matchingService.js';
import { buildExpectedHashes, generatePrivateQuestions } from '../services/verificationService.js';
import { logger } from '../utils/logger.js';

export async function seedDatabase({ force = false } = {}) {
  const existingLost = await repos.lostItems.countDocuments();
  if (existingLost > 0 && !force) {
    logger.info('Database already seeded; skipping auto-seed', { existingLost });
    return { skipped: true };
  }

  if (force) {
    await Promise.all([
      repos.users.clearAll(),
      repos.lostItems.clearAll(),
      repos.foundItems.clearAll(),
      repos.matches.clearAll(),
      repos.verifications.clearAll(),
      repos.notifications.clearAll(),
      repos.recoveries.clearAll(),
      repos.agentActivities.clearAll(),
    ]);
  }

  // Sample non-privileged demo accounts use a clearly labeled demo-only hash
  const demoUserPassHash = await bcrypt.hash('DemoStudent!2026', 8);
  const demoFinderPassHash = await bcrypt.hash('DemoFinder!2026', 8);
  const adminPassHash = env.demoAdminPassword
    ? await bcrypt.hash(env.demoAdminPassword, 10)
    : '';

  const studentUser = await repos.users.create({
    fullName: 'Aarav Patel',
    email: 'aarav.patel@northbridge.edu',
    passwordHash: demoUserPassHash,
    role: 'user',
    campusId: 'NB-2026-4108',
    department: 'Computer Science',
  });

  const finderUser = await repos.users.create({
    fullName: 'Maya Lin',
    email: 'maya.lin@northbridge.edu',
    passwordHash: demoFinderPassHash,
    role: 'finder',
    campusId: 'NB-2025-1982',
    department: 'Mechanical Engineering',
  });

  const adminUser = await repos.users.create({
    fullName: 'Dr. Elena Vance',
    email: env.demoAdminEmail.toLowerCase(),
    passwordHash: adminPassHash,
    role: 'admin',
    campusId: 'NB-STAFF-0042',
    department: 'Campus Security & Lost Property',
  });

  const lostSpecs = [
    {
      itemName: 'Black Leather Bifold Wallet',
      category: 'Wallets',
      description: 'Small black full-grain leather bifold wallet lost in the college library quiet study wing.',
      imageUrl: '/src/assets/images/item_black_wallet_1796896537387.jpg',
      colour: 'Black',
      brand: 'Classic Leathercraft',
      dateLost: '2026-12-10',
      approximateTime: '10:30',
      location: 'Central Research Library',
      latitude: 37.4275,
      longitude: -122.1697,
      hiddenIdentifyingCharacteristics: 'Blue Northbridge Metro card inside slot 2, gold embossed initials A.P. on inner flap.',
      status: 'Potential Match Found',
    },
    {
      itemName: 'Cobalt Blue Insulated Water Bottle',
      category: 'Accessories',
      description: '710ml matte cobalt blue stainless steel Hydro-Core bottle with black screw loop cap.',
      imageUrl: '/src/assets/images/item_blue_bottle_1796896535903.jpg',
      colour: 'Cobalt Blue',
      brand: 'Hydro-Core 710ml',
      dateLost: '2026-12-09',
      approximateTime: '13:10',
      location: 'Northbridge Commons Cafeteria',
      latitude: 37.4264,
      longitude: -122.1712,
      hiddenIdentifyingCharacteristics: 'Small crescent dent near the bottom base and initials M.K. scratched under cap.',
      status: 'Ownership Verification',
    },
    {
      itemName: 'Northbridge Student ID Card',
      category: 'Identity Cards',
      description: 'University smart PVC student ID card in a clear protective sleeve dropped near Science Hall.',
      imageUrl: '',
      colour: 'Navy & White',
      brand: 'Northbridge SmartID CR80',
      dateLost: '2026-12-08',
      approximateTime: '09:15',
      location: 'Maxwell Science Lecture Hall',
      latitude: 37.4293,
      longitude: -122.1682,
      hiddenIdentifyingCharacteristics: 'ID ends in 4108 with small hologram sticker on lower back corner.',
      status: 'Recovery Approved',
    },
    {
      itemName: 'Silver Lumina Ultrabook 14"',
      category: 'Electronics',
      description: 'Slim brushed silver aluminum ultrabook laptop left in Turing Engineering Lab B.',
      imageUrl: '/src/assets/images/item_silver_laptop_1796896536345.jpg',
      colour: 'Silver',
      brand: 'Lumina Ultrabook 14',
      dateLost: '2026-12-09',
      approximateTime: '17:15',
      location: 'Turing Engineering Laboratories',
      latitude: 37.4288,
      longitude: -122.1726,
      hiddenIdentifyingCharacteristics: 'Hexagonal Mars Rover sticker on bottom chassis near serial 8842X.',
      status: 'Administrator Review',
    },
    {
      itemName: 'Matte Black Aegis Commuter Backpack',
      category: 'Bags',
      description: 'Black technical commuter backpack with diagonal front zip pocket and D-ring loop.',
      imageUrl: '/src/assets/images/item_black_backpack_1796896537554.jpg',
      colour: 'Black',
      brand: 'Aegis Commuter Pack',
      dateLost: '2026-12-08',
      approximateTime: '16:00',
      location: 'Horizon Student Union',
      latitude: 37.4258,
      longitude: -122.1684,
      hiddenIdentifyingCharacteristics: 'Contains spiral discrete math notebook and silver titanium pen inside top zip pocket.',
      status: 'Potential Match Found',
    },
    {
      itemName: 'Casio fx-991EX Scientific Calculator',
      category: 'Electronics',
      description: 'Graphite and silver Casio ClassWiz scientific calculator with protective slide cover.',
      imageUrl: '',
      colour: 'Graphite',
      brand: 'Casio fx-991EX',
      dateLost: '2026-12-06',
      approximateTime: '15:20',
      location: 'Turing Engineering Laboratories',
      latitude: 37.4288,
      longitude: -122.1726,
      hiddenIdentifyingCharacteristics: 'Yellow sticky note with Fourier transform formulas taped inside slide lid.',
      status: 'AI Analysis',
    },
    {
      itemName: 'Aether Audio Wireless Earbuds',
      category: 'Electronics',
      description: 'Matte charcoal wireless Bluetooth earbuds in charging case with cyan LED indicator.',
      imageUrl: '/src/assets/images/item_bluetooth_earbuds_1796896536747.jpg',
      colour: 'Charcoal',
      brand: 'Aether Audio Buds Pro',
      dateLost: '2026-12-07',
      approximateTime: '19:20',
      location: 'West Gate Student Parking',
      latitude: 37.4252,
      longitude: -122.1741,
      hiddenIdentifyingCharacteristics: 'Bluetooth pairing name Aarav-Audio-09 and medium foam tip on left earbud.',
      status: 'Item Returned',
    },
    {
      itemName: 'Algorithms & Data Structures Textbook',
      category: 'Books',
      description: 'Hardcover 4th Edition Computer Science algorithms textbook in navy blue cover.',
      imageUrl: '',
      colour: 'Navy Blue',
      brand: 'MIT Academic Press',
      dateLost: '2026-12-09',
      approximateTime: '19:45',
      location: 'Central Research Library',
      latitude: 37.4275,
      longitude: -122.1697,
      hiddenIdentifyingCharacteristics: 'Pencil annotations on chapter 7 graph traversal margin and name initials inside cover.',
      status: 'Potential Match Found',
    },
  ];

  const foundSpecs = [
    {
      itemName: 'Black Leather Wallet',
      category: 'Wallets',
      description: 'Found a black leather bifold wallet near Central Research Library study carrel.',
      imageUrl: '/src/assets/images/item_black_wallet_1796896537387.jpg',
      colour: 'Black',
      brand: 'Classic Leathercraft',
      dateFound: '2026-12-10',
      approximateTime: '11:15',
      location: 'Central Research Library',
      latitude: 37.4275,
      longitude: -122.1697,
      currentStorageLocation: 'Library Level 1 Security Desk — Locker B4',
      privateFinderNotes: 'Contains blue metro card and AP monogram.',
      status: 'Potential Match Found',
    },
    {
      itemName: 'Blue Stainless Steel Hydro-Core Flask',
      category: 'Accessories',
      description: 'Picked up a matte blue Hydro-Core water bottle near Commons Cafeteria patio.',
      imageUrl: '/src/assets/images/item_blue_bottle_1796896535903.jpg',
      colour: 'Cobalt Blue',
      brand: 'Hydro-Core 710ml',
      dateFound: '2026-12-09',
      approximateTime: '13:45',
      location: 'Northbridge Commons Cafeteria',
      latitude: 37.4264,
      longitude: -122.1712,
      currentStorageLocation: 'Commons Cafeteria East Counter',
      privateFinderNotes: 'Crescent dent on lower base.',
      status: 'Ownership Verification',
    },
    {
      itemName: 'University Student ID Badge',
      category: 'Identity Cards',
      description: 'Found a Northbridge Student ID card near Maxwell Science Lecture Hall steps.',
      imageUrl: '',
      colour: 'White & Navy',
      brand: 'Northbridge SmartID CR80',
      dateFound: '2026-12-08',
      approximateTime: '09:50',
      location: 'Maxwell Science Lecture Hall',
      latitude: 37.4293,
      longitude: -122.1682,
      currentStorageLocation: 'Founders Admin Office — Room 104',
      privateFinderNotes: 'Badge suffix 4108.',
      status: 'Recovery Approved',
    },
    {
      itemName: 'Silver Aluminum Ultrabook Laptop',
      category: 'Electronics',
      description: 'Found a silver 14-inch Lumina ultrabook on workbench 4 inside Turing Engineering Labs.',
      imageUrl: '/src/assets/images/item_silver_laptop_1796896536345.jpg',
      colour: 'Silver',
      brand: 'Lumina Ultrabook 14',
      dateFound: '2026-12-09',
      approximateTime: '18:00',
      location: 'Turing Engineering Laboratories',
      latitude: 37.4288,
      longitude: -122.1726,
      currentStorageLocation: 'Founders Admin Office Vault — Shelf E1',
      privateFinderNotes: 'Hexagonal Mars Rover sticker on underside, serial 8842X.',
      status: 'Administrator Review',
    },
    {
      itemName: 'Black Aegis Commuter Daypack',
      category: 'Bags',
      description: 'Unattended matte black Aegis backpack found by Horizon Student Union west staircase.',
      imageUrl: '/src/assets/images/item_black_backpack_1796896537554.jpg',
      colour: 'Matte Black',
      brand: 'Aegis Commuter Pack',
      dateFound: '2026-12-08',
      approximateTime: '16:35',
      location: 'Horizon Student Union',
      latitude: 37.4258,
      longitude: -122.1684,
      currentStorageLocation: 'Student Union Information Desk — Vault 2',
      privateFinderNotes: 'Math notebook and silver pen inside front zip.',
      status: 'Potential Match Found',
    },
    {
      itemName: 'Casio ClassWiz Scientific Calculator',
      category: 'Electronics',
      description: 'Graphite Casio scientific calculator turned in after circuits exam in Science Hall.',
      imageUrl: '',
      colour: 'Graphite',
      brand: 'Casio fx-991EX',
      dateFound: '2026-12-06',
      approximateTime: '16:10',
      location: 'Maxwell Science Lecture Hall',
      latitude: 37.4293,
      longitude: -122.1682,
      currentStorageLocation: 'Science Hall Porter Office',
      privateFinderNotes: 'Sticky note inside cover.',
      status: 'AI Analysis',
    },
    {
      itemName: 'Charcoal Aether Bluetooth Earbuds Case',
      category: 'Electronics',
      description: 'Matte charcoal Aether earbuds in charging case found by West Gate Parking Gatehouse 2.',
      imageUrl: '/src/assets/images/item_bluetooth_earbuds_1796896536747.jpg',
      colour: 'Matte Charcoal',
      brand: 'Aether Audio Buds Pro',
      dateFound: '2026-12-07',
      approximateTime: '19:40',
      location: 'West Gate Student Parking',
      latitude: 37.4252,
      longitude: -122.1741,
      currentStorageLocation: 'Returned to Verified Owner',
      privateFinderNotes: 'Pairs as Aarav-Audio-09.',
      status: 'Item Returned',
    },
    {
      itemName: 'Algorithms & Data Structures Textbook (4th Ed.)',
      category: 'Books',
      description: 'Hardcover computer science textbook found on table 12 in Central Research Library.',
      imageUrl: '',
      colour: 'Navy Blue',
      brand: 'MIT Academic Press',
      dateFound: '2026-12-09',
      approximateTime: '20:10',
      location: 'Central Research Library',
      latitude: 37.4275,
      longitude: -122.1697,
      currentStorageLocation: 'Library Level 1 Circulation Desk',
      privateFinderNotes: 'Pencil notes on Chapter 7.',
      status: 'Potential Match Found',
    },
  ];

  const createdLost = [];
  for (const spec of lostSpecs) {
    createdLost.push(
      await repos.lostItems.create({
        ...spec,
        ownerId: String(studentUser._id),
        ownerName: studentUser.fullName,
        contactInfo: studentUser.email,
        flagged: false,
        imageAnalysis: {
          category: spec.category,
          color: spec.colour,
          object: spec.itemName,
          features: ['Seeded campus demonstration item'],
          brand: spec.brand,
          analysisMode: 'DEMO',
          summary: `DEMO visual profile for ${spec.itemName}.`,
        },
      })
    );
  }

  const createdFound = [];
  for (const spec of foundSpecs) {
    createdFound.push(
      await repos.foundItems.create({
        ...spec,
        finderId: String(finderUser._id),
        finderName: finderUser.fullName,
        flagged: false,
        imageAnalysis: {
          category: spec.category,
          color: spec.colour,
          object: spec.itemName,
          features: ['Seeded campus found item'],
          brand: spec.brand,
          analysisMode: 'DEMO',
          summary: `DEMO visual profile for ${spec.itemName}.`,
        },
      })
    );
  }

  // Create matched pairs (at least 5 high-confidence demonstration matches)
  const createdMatches = [];
  for (let i = 0; i < 6; i++) {
    const scored = scoreItemPair(createdLost[i], createdFound[i], undefined, 'DEMO');
    createdMatches.push(await upsertMatchRecord(scored));
  }
  // Match earbuds pair #7 too
  const earbudsMatch = await upsertMatchRecord(
    scoreItemPair(createdLost[6], createdFound[6], undefined, 'DEMO')
  );
  createdMatches.push(earbudsMatch);

  // Create 3 recovery requests
  await repos.recoveries.create({
    matchId: String(createdMatches[3]._id), // Silver laptop
    lostItemId: String(createdLost[3]._id),
    foundItemId: String(createdFound[3]._id),
    ownerId: String(studentUser._id),
    finderId: String(finderUser._id),
    recoveryStatus: 'Administrator Review',
    handoverLocation: createdFound[3].currentStorageLocation,
    approvalStatus: 'pending',
    notes: 'Claimant passed verification with 94/100 alignment.',
  });

  await repos.recoveries.create({
    matchId: String(createdMatches[2]._id), // Student ID card
    lostItemId: String(createdLost[2]._id),
    foundItemId: String(createdFound[2]._id),
    ownerId: String(studentUser._id),
    finderId: String(finderUser._id),
    recoveryStatus: 'Recovery Approved',
    handoverLocation: createdFound[2].currentStorageLocation,
    approvalStatus: 'approved',
    notes: 'Approved by Dr. Elena Vance for desk pickup.',
  });

  await repos.recoveries.create({
    matchId: String(earbudsMatch._id), // Wireless earbuds
    lostItemId: String(createdLost[6]._id),
    foundItemId: String(createdFound[6]._id),
    ownerId: String(studentUser._id),
    finderId: String(finderUser._id),
    recoveryStatus: 'Item Returned',
    handoverLocation: 'West Gate Gatehouse 2',
    approvalStatus: 'approved',
    recoveryDate: new Date().toISOString(),
    notes: 'Returned to verified owner.',
  });

  // Seed verification for Silver Laptop (pending admin)
  const laptopQs = await generatePrivateQuestions(createdLost[3]);
  const laptopHashes = await buildExpectedHashes(createdLost[3]);
  await repos.verifications.create({
    matchId: String(createdMatches[3]._id),
    lostItemId: String(createdLost[3]._id),
    foundItemId: String(createdFound[3]._id),
    ownerId: String(studentUser._id),
    claimantName: studentUser.fullName,
    privateQuestions: laptopQs.questions,
    ...laptopHashes,
    submittedAnswers: {
      q1: 'Hexagonal Mars Rover sticker on bottom plate',
      q2: '8842X',
      q3: 'Mountain night sky wallpaper',
    },
    verificationAttempts: 1,
    maxAttempts: 3,
    verificationResult: {
      score: 94,
      recommendation: 'recommend_admin_review',
      notes: ['Sticker geometry and serial suffix 8842X align with protected report traits.'],
      mode: 'DEMO',
    },
    adminReviewStatus: 'pending_admin',
  });

  // Seed 6 agent activities
  const agentSeeds = [
    ['Image Detective', 'Analyze Black Leather Wallet photograph', 'Identified Wallets / Black pebbled leather'],
    ['Description Analyst', 'Parse lost & found descriptions for CASE-01', 'Extracted 8 keywords, 0 conflicts'],
    ['Location Tracker', 'Compare campus coordinates for Central Library', '0m separation, +45m time window'],
    ['Matching Detective', 'Score candidate lost-found pair', 'Ranked 94% match confidence'],
    ['Ownership Verification Agent', 'Generate private challenge questions', '3 zero-leak verification questions prepared'],
    ['Recovery Coordinator', 'Dispatch match notification & stage recovery', 'Notified owner; queued Library Locker B4'],
  ];

  for (const [agentName, task, outputSummary] of agentSeeds) {
    await repos.agentActivities.create({
      agentName,
      investigationId: 'INV-SEED-01',
      task,
      inputSummary: 'Black Leather Bifold Wallet',
      outputSummary,
      status: 'completed',
      mode: 'DEMO',
      executionTimeMs: 145,
    });
  }

  // Sample notifications
  await repos.notifications.create({
    userId: String(studentUser._id),
    title: 'Potential Match Found: Black Leather Bifold Wallet',
    message: 'Matching Detective detected a strong candidate match at Central Research Library.',
    notificationType: 'potential_match',
    readStatus: false,
    targetPage: 'find-item',
    relatedId: String(createdMatches[0]._id),
  });

  await repos.notifications.create({
    userId: String(adminUser._id),
    title: 'Verification Ready for Review: Silver Lumina Ultrabook 14"',
    message: 'Claimant verification scored 94/100 and requires administrator approval.',
    notificationType: 'verification_completed',
    readStatus: false,
    targetPage: 'admin-panel',
    relatedId: String(createdMatches[3]._id),
  });

  logger.info('Seeded FindIt AI demo database cleanly', {
    lost: createdLost.length,
    found: createdFound.length,
    matches: createdMatches.length,
  });

  return {
    skipped: false,
    users: 3,
    lost: createdLost.length,
    found: createdFound.length,
    matches: createdMatches.length,
  };
}

// Allow CLI execution: node server/src/seed/seedDatabase.js
const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  connectDatabase()
    .then(() => seedDatabase({ force: true }))
    .then((res) => {
      console.log('Seed completed:', res);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
