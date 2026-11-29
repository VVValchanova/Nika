# Motion decisions

| Interaction | Reason | Reduced motion |
| --- | --- | --- |
| Route line updates after a station or departure changes | Connects the choice in the planner with the view on the map | The completed route appears immediately |
| A selected departure's detail strip lifts in briefly | Shows where the new times and price appeared | The strip updates immediately without movement |
| Pressed search button scales slightly for 120 ms | Confirms input before the next screen arrives | The button changes color immediately |

The initial page renders without an entrance animation. The map is usable while the style loads and uses the existing two-dimensional fallback when WebGL is unavailable.

Motion reference: [Emil Kowalski, Great Animations](https://emilkowal.ski/ui/great-animations). The map interaction uses Nika's existing MapLibre implementation.
