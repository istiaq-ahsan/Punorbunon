/**
 * Get maker identifiers that belong to cohorts owned by a trainer.
 * @param {object} db Versioned mock database.
 * @param {string} trainerId Trainer user identifier.
 * @returns {Set<string>} Maker identifiers in the trainer's cohorts.
 */
export function getTrainerMakerIds(db, trainerId) {
  const cohorts = new Set(
    db.cohorts
      .filter((cohort) => cohort.trainerId === trainerId)
      .map((cohort) => cohort.id),
  );

  return new Set(
    db.cohortMembers
      .filter((member) => cohorts.has(member.cohortId))
      .filter((member) => {
        const profile = db.makerProfiles.find((entry) => entry.userId === member.makerId);
        return profile?.cohortId === member.cohortId;
      })
      .map((member) => member.makerId),
  );
}

/**
 * Get cohort identifiers assigned to a trainer.
 * @param {object} db Versioned mock database.
 * @param {string} trainerId Trainer user identifier.
 * @returns {string[]} Cohort identifiers.
 */
export function getTrainerCohortIds(db, trainerId) {
  return db.cohorts
    .filter((cohort) => cohort.trainerId === trainerId)
    .map((cohort) => cohort.id);
}
