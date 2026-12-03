/**
 * Calculates the center of a polygon as the average of its corners.
 *
 * The corners come as `[longitude, latitude]`, which is the GeoJSON order,
 * while the result uses the names the weather provider expects.
 * For parcels this average is close enough to the real center.
 *
 * @param {Array<[number, number]>} vertices - Open list of `[longitude, latitude]` corners.
 * @returns {{ latitude: number, longitude: number }} The center of the polygon.
 */
export function getPolygonCenter(vertices) {
    if (!Array.isArray(vertices) || vertices.length === 0) {
        throw new Error('The polygon has no corners.');
    }

    let latitudeSum = 0;
    let longitudeSum = 0;

    for (const [longitude, latitude] of vertices) {
        latitudeSum += latitude;
        longitudeSum += longitude;
    }

    return {
        latitude: latitudeSum / vertices.length,
        longitude: longitudeSum / vertices.length,
    };
}
