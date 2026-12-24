import mongoose from 'mongoose';

const ballSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
    },
    seq: {
      type: Number,
      required: true,
    },
    cycle: {
      type: Number,
      required: true,
    },
    innings: {
      type: Number,
      required: true,
    },
    over: {
      type: Number,
      required: true,
    },
    batter: {
      type: String,
      required: true,
    },
    nonStriker: {
      type: String,
      required: true,
    },
    bowler: {
      type: String,
      required: true,
    },
    runs: {
      type: Number,
      required: true,
    },
    extras: {
      wide: { type: Number, default: 0 },
      noBall: { type: Number, default: 0 },
      bye: { type: Number, default: 0 },
    },
    wicket: {
      isWicket: { type: Boolean, default: false },
      kind: { type: String, default: null },
      playerOut: { type: String, default: null },
    },
    totals: {
      runs: { type: Number, required: true },
      wickets: { type: Number, required: true },
      legalBalls: { type: Number, required: true },
      overs: { type: String, required: true },
    },
    commentary: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });
ballSchema.index({ matchId: 1, cycle: 1 });

export const Ball = mongoose.model('Ball', ballSchema);
