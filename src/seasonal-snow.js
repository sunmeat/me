// End of February 28, 2027 in Kyiv (UTC+02:00).
export const SNOW_END = Date.parse("2027-03-01T00:00:00+02:00");
export function showSeasonalSnow(now = Date.now()) {
    return now < SNOW_END;
}
