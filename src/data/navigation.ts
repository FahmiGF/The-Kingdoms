export const navigation = {
  clusterSize: 8,
  flowThreshold: 15,
  infantryRadius: .23,
  cavalryRadius: .34,
  engineRadius: .51,
  avoidanceHorizon: .85
};
export function unitRadius(name='') {
  if (/Tank|Mechanized Artillery/.test(name)) return navigation.engineRadius;
  if (/Knight|Mounted|Rider|Lancer|Horse/.test(name)) return navigation.cavalryRadius;
  return navigation.infantryRadius;
}
