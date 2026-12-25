import mongoose from 'mongoose';

const commentaryCacheSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
    },
    scriptIndex: {
      type: Number,
      required: true,
    },
    text: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

commentaryCacheSchema.index({ matchId: 1, scriptIndex: 1 }, { unique: true });

export const CommentaryCache = mongoose.model('CommentaryCache', commentaryCacheSchema);
