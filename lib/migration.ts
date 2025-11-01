/**
 * Database Migration Utilities
 * Use these to update existing data when schema changes
 */

import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from './firebaseConfig';
import { Turf } from './types';

/**
 * Add owner fields to existing turfs that don't have them
 * Run this once if you have old turfs without owner information
 */
export async function migrateOldTurfsWithOwnerInfo(): Promise<{
  total: number;
  updated: number;
  skipped: number;
}> {
  console.log('🔄 Starting migration: Adding owner info to old turfs...');
  
  let total = 0;
  let updated = 0;
  let skipped = 0;

  try {
    const turfsRef = collection(db, 'turfs');
    const snapshot = await getDocs(turfsRef);
    total = snapshot.size;

    for (const docSnap of snapshot.docs) {
      const turf = { id: docSnap.id, ...docSnap.data() } as Turf;

      // Check if turf already has owner info
      if (turf.ownerId && turf.ownerName && turf.ownerEmail) {
        console.log(`✓ Skipping ${turf.name} - already has owner info`);
        skipped++;
        continue;
      }

      // Add default owner info for old turfs
      const turfRef = doc(db, 'turfs', turf.id);
      await updateDoc(turfRef, {
        ownerId: turf.ownerId || 'admin',
        ownerName: turf.ownerName || 'Admin',
        ownerEmail: turf.ownerEmail || 'admin@turfbook.com',
        ownerRazorpayId: turf.ownerRazorpayId || '',
        isActive: turf.isActive !== undefined ? turf.isActive : true,
      });

      console.log(`✅ Updated ${turf.name} with owner info`);
      updated++;
    }

    console.log(`
🎉 Migration Complete!
━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Total turfs: ${total}
  Updated: ${updated}
  Skipped: ${skipped}
━━━━━━━━━━━━━━━━━━━━━━━━━━━
    `);

    return { total, updated, skipped };
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  }
}

/**
 * Check which turfs are missing owner information
 */
export async function checkTurfsWithoutOwnerInfo(): Promise<Turf[]> {
  console.log('🔍 Checking for turfs without owner info...');

  try {
    const turfsRef = collection(db, 'turfs');
    const snapshot = await getDocs(turfsRef);
    
    const turfsWithoutOwner: Turf[] = [];

    snapshot.forEach((docSnap) => {
      const turf = { id: docSnap.id, ...docSnap.data() } as Turf;
      
      if (!turf.ownerId || !turf.ownerName || !turf.ownerEmail) {
        turfsWithoutOwner.push(turf);
        console.log(`⚠️ Found: ${turf.name} (missing owner info)`);
      }
    });

    if (turfsWithoutOwner.length === 0) {
      console.log('✅ All turfs have owner information');
    } else {
      console.log(`⚠️ Found ${turfsWithoutOwner.length} turf(s) without owner info`);
    }

    return turfsWithoutOwner;
  } catch (error) {
    console.error('❌ Check failed:', error);
    throw error;
  }
}

/**
 * Usage in browser console:
 * 
 * import { migrateOldTurfsWithOwnerInfo, checkTurfsWithoutOwnerInfo } from './lib/migration';
 * 
 * // Check which turfs need migration
 * const turfsToMigrate = await checkTurfsWithoutOwnerInfo();
 * 
 * // Run migration
 * const result = await migrateOldTurfsWithOwnerInfo();
 * console.log(result);
 */
