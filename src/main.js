import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import './main.css';

const accessToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;
let map;
let center = [85.5372148928804, 27.619269303571087];

let ap1 = [85.5370376, 27.6194317];
let ap2 = [85.5371505, 27.6193143];
let ap3 = [85.5371227, 27.6195309];

// Fence state
let fencePoints = [];
let markers = [];
let fenceClosed = false;

function emptyGeoJSON() {
    return { type: 'FeatureCollection', features: [] };
}

function addMarker(lng, lat) {
    const el = document.createElement('div');
    const isFirst = fencePoints.length === 0;

    el.style.cssText = `
        width:${isFirst ? 14 : 14}px;
        height:${isFirst ? 14 : 14}px;
        border-radius:50%;
        background:${isFirst ? '#f59e0b' : '#3b82f6'};
        border:2px solid white;
        box-shadow:0 0 6px rgba(0,0,0,0.5);
        cursor:pointer;
    `;
    return new mapboxgl.Marker({ element: el }).setLngLat([lng, lat]).addTo(map);
}

function updateFence(closed) {
    if (fencePoints.length < 2) return;

    const coords = closed
        ? [...fencePoints, fencePoints[0]]
        : fencePoints;

    const feature = closed
        ? { type: 'Feature', geometry: { type: 'Polygon', coordinates: [coords] } }
        : { type: 'Feature', geometry: { type: 'LineString', coordinates: coords } };

    map.getSource('fence').setData({
        type: 'FeatureCollection',
        features: [feature]
    });
}

function closeFence() {
    fenceClosed = true;
    const firstEl = markers[0]?.getElement();
    if (firstEl) {
        firstEl.style.animation = 'none';
        firstEl.style.background = '#3b82f6';
        firstEl.style.width = '14px';
        firstEl.style.height = '14px';
    }
    updateFence(true);
}

function clearFence() {
    fencePoints = [];
    fenceClosed = false;
    markers.forEach(m => m.remove());
    markers = [];
    if (map.getSource('fence')) {
        map.getSource('fence').setData(emptyGeoJSON());
    }
}

function initMap() {
    map = new mapboxgl.Map({
        container: 'map-container',
        style: 'mapbox://styles/mapbox/dark-v11',
        config: {
            basemap: {
                lightPreset: 'night'
            }
        },
        pitch: 0,
        bearing: 0,
        accessToken,
        center,
        zoom: 17,
        antialias: true,
    });

    map.on('load', () => {
        map.addSource('fence', {
            type: 'geojson',
            data: emptyGeoJSON()
        });


        map.addSource('triangulation', {
            type: 'geojson',
            data: {
                type: 'FeatureCollection',
                features: [{
                    type: 'Feature',
                    geometry: {
                        type: 'Polygon',
                        coordinates: [[ap1, ap2, ap3, ap1]]
                    }
                }]
            }
        });

        map.addLayer({
            id: 'triangulation-fill',
            type: 'fill',
            source: 'triangulation',
            paint: {
                'fill-color': '#badc58',
                'fill-opacity': 0.15
            }
        });

        map.addLayer({
            id: 'triangulation-outline',
            type: 'line',
            source: 'triangulation',
            paint: {
                'line-color': '#badc58',
                'line-width': 2,
                'line-opacity': 0.8
            }
        });

        map.addLayer({
            id: 'fence-fill',
            type: 'fill',
            source: 'fence',
            paint: {
                'fill-color': '#3b82f6',
                'fill-opacity': 0.18
            }
        });

        map.addLayer({
            id: 'fence-outline',
            type: 'line',
            source: 'fence',
            paint: {
                'line-color': '#3b82f6',
                'line-width': 2,
                'line-dasharray': [4, 2]
            }
        });
    });

    map.on('click', (e) => {
        if (fenceClosed) return;

        const { lng, lat } = e.lngLat;

        if (fencePoints.length >= 3) {
            const first = map.project(fencePoints[0]);
            const clicked = map.project([lng, lat]);
            const dist = Math.hypot(first.x - clicked.x, first.y - clicked.y);

            if (dist < 15) {
                closeFence();
                return;
            }
        }


        markers.push(addMarker(lng, lat));
        fencePoints.push([lng, lat]);
        updateFence(false);
    });

    map.on('contextmenu', () => {
        clearFence();
    });
}

function app() {
    initMap();
}

app();
