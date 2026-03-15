<script lang="ts">
    import maplibregl from 'maplibre-gl';
    import 'maplibre-gl/dist/maplibre-gl.css';
    import {onMount} from "svelte";

    let mapElement: HTMLElement;

    onMount(() => {
        const map = new maplibregl.Map({
            container: mapElement, // container id
            style: 'https://tiles.openfreemap.org/styles/liberty', // style URL
            center: [114.1476115, 22.2830318], // starting position [lng, lat]
            zoom: 15, // starting zoom
            pitch: 30
        });

        // create the popup
        const popup = new maplibregl.Popup({offset: 25}).setHTML(
            'Construction on the <strong>Washington Monument</strong> began in 1848.' +
            '<a href="#visit-23">More info</a>.'
        );

        const marker1 = new maplibregl.Marker()
            .setLngLat([114.1876115, 22.2530318])
            .setPopup(popup) // sets a popup on this marker
            .addTo(map);

        const marker2 = new maplibregl.Marker()
            .setLngLat([114.1476115, 22.2830318])
            .setPopup(popup) // sets a popup on this marker
            .addTo(map);
    })
</script>

<div bind:this={mapElement} style="aspect-ratio: 16/9; width: 100%"></div>