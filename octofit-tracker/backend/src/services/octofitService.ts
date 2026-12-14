import { Types } from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  return Activity.find().lean();
}

function badRequest(message: string) {
  return Object.assign(new Error(message), { status: 400 });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw badRequest('Activity must be an object');

  const { userId, teamId, type, minutes, occurredAt } = input;
  if (typeof userId !== 'string' || !Types.ObjectId.isValid(userId)) throw badRequest('A valid userId is required');
  if (typeof teamId !== 'string' || !Types.ObjectId.isValid(teamId)) throw badRequest('A valid teamId is required');
  if (typeof type !== 'string' || type.trim().length === 0) throw badRequest('Activity type is required');
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) throw badRequest('Minutes must be a positive number');

  let activityDate = new Date();
  if (occurredAt !== undefined) {
    if (typeof occurredAt !== 'string' && typeof occurredAt !== 'number') throw badRequest('occurredAt must be a valid date');
    activityDate = new Date(occurredAt);
    if (Number.isNaN(activityDate.getTime())) throw badRequest('occurredAt must be a valid date');
  }

  const [user, team] = await Promise.all([
    User.exists({ _id: userId }),
    Team.exists({ _id: teamId }),
  ]);
  if (!user || !team) throw Object.assign(new Error('User or team not found'), { status: 404 });

  return Activity.create({
    user: userId,
    team: teamId,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: activityDate,
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) throw badRequest('Team must be an object');

  const { name, mascot, members } = input;
  if (typeof name !== 'string' || name.trim().length === 0) throw badRequest('Team name is required');
  if (typeof mascot !== 'string' || mascot.trim().length === 0) throw badRequest('Team mascot is required');
  if (members !== undefined && !Array.isArray(members)) throw badRequest('Team members must be an array');

  const memberIds: string[] = [];
  for (const memberId of members ?? []) {
    if (typeof memberId !== 'string' || !Types.ObjectId.isValid(memberId)) {
      throw badRequest('Each team member must have a valid ID');
    }
    memberIds.push(memberId);
  }

  const distinctMemberIds = [...new Set(memberIds)];
  const existingMembers = await User.find({ _id: { $in: distinctMemberIds } }).select('_id').lean();
  if (existingMembers.length !== distinctMemberIds.length) {
    throw Object.assign(new Error('One or more team members were not found'), { status: 404 });
  }

  return Team.create({ name: name.trim(), mascot: mascot.trim(), members: distinctMemberIds });
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate<{ teamName: string; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    {
      $lookup: {
        from: Team.collection.name,
        localField: '_id',
        foreignField: '_id',
        as: 'team',
      },
    },
    { $unwind: '$team' },
    { $project: { _id: 0, teamName: '$team.name', totalPoints: 1 } },
    { $sort: { totalPoints: -1, teamName: 1 } },
  ]);
  return totals.map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) throw Object.assign(new Error('User not found'), { status: 404 });

  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  let workouts = await Workout.find({ focus: user.fitnessGoal }).lean();
  if (workouts.length === 0 && recentActivity) {
    workouts = await Workout.find({ focus: recentActivity.type }).lean();
  }

  const reason = recentActivity
    ? `Recommended based on your recent ${recentActivity.type} activity and ${user.fitnessGoal} goal.`
    : `Recommended to support your ${user.fitnessGoal} goal.`;
  return workouts.map((workout) => ({ ...workout, reason }));
}

export { User };
