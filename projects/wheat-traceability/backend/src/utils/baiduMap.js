const BAIDU_GEOCODING_ENDPOINT = 'https://api.map.baidu.com/geocoding/v3/';

const hasCoordinates = (stage) =>
  stage &&
  stage.latitude !== null &&
  stage.latitude !== undefined &&
  stage.latitude !== '' &&
  stage.longitude !== null &&
  stage.longitude !== undefined &&
  stage.longitude !== '';

const geocodeAddress = async (address) => {
  const ak = process.env.BAIDU_MAP_SERVER_AK;
  if (!ak) {
    throw new Error('BAIDU_MAP_SERVER_AK is not configured');
  }

  const url = new URL(BAIDU_GEOCODING_ENDPOINT);
  url.searchParams.set('address', address);
  url.searchParams.set('output', 'json');
  url.searchParams.set('ak', ak);

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw new Error(`Baidu geocoding request failed with status ${response.status}`);
  }

  const payload = await response.json();
  if (payload.status !== 0 || !payload.result?.location) {
    throw new Error(payload.message || `Baidu geocoding failed for address: ${address}`);
  }

  return {
    latitude: Number(payload.result.location.lat),
    longitude: Number(payload.result.location.lng),
    precise: payload.result.precise,
    confidence: payload.result.confidence,
    level: payload.result.level,
  };
};

const enrichStagesWithCoordinates = async (stages = []) => {
  const cache = new Map();

  return Promise.all(
    stages.map(async (stage) => {
      if (hasCoordinates(stage) || !stage?.locationName) {
        return stage;
      }

      const key = String(stage.locationName).trim();
      if (!key) return stage;

      if (!cache.has(key)) {
        cache.set(key, geocodeAddress(key));
      }

      try {
        const point = await cache.get(key);
        return {
          ...stage,
          latitude: point.latitude,
          longitude: point.longitude,
          geocodeMeta: {
            precise: point.precise,
            confidence: point.confidence,
            level: point.level,
          },
        };
      } catch (error) {
        return {
          ...stage,
          geocodeError: error.message,
        };
      }
    })
  );
};

module.exports = {
  geocodeAddress,
  enrichStagesWithCoordinates,
};
