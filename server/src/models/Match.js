import mongoose from 'mongoose';

const matchSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      unique: true,
    },
    title: {
      type: String,
      required: true,
    },
    format: {
      type: String,
      default: 'T20',
    },
    status: {
      type: String,
      default: 'live',
    },
    teams: {
      home: { type: String, required: true },
      away: { type: String, required: true },
    },
    currentCycle: {
      type: Number,
      default: 1,
    },
    lastSeq: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

export const Match = mongoose.model('Match', matchSchema);
