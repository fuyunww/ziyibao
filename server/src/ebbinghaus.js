function calculateNextReviewTime(addTime, reviewCount, masteryLevel) {
  const baseIntervals = [20 / (60 * 24), 1, 3, 7, 15, 30, 60]
  let intervalIndex = Math.min(reviewCount, baseIntervals.length - 1)
  if (masteryLevel === 0) intervalIndex = Math.max(0, intervalIndex - 1)
  else if (masteryLevel === 2) intervalIndex = Math.min(baseIntervals.length - 1, intervalIndex + 1)
  const intervalDays = baseIntervals[intervalIndex]
  const nextTime = new Date(addTime)
  const ms = intervalDays * 24 * 60 * 60 * 1000
  nextTime.setTime(nextTime.getTime() + ms)
  return nextTime
}

module.exports = { calculateNextReviewTime }
