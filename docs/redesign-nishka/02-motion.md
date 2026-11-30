# „Нишка“ · 02 — Motion: why each animation exists

Rules: animate transform, opacity, filter and clip-path only; one hero entrance per page under 1.2 s;
text readable from frame one; everything has a reduced-motion fallback (last column).

| Animation | Where | Why it exists | Reduced motion |
|---|---|---|---|
| Network pulses | home Stage | Shows the network is alive: trains moving at night | one still frame |
| Route lights up | home Stage | Confirms the planner and the field are connected | static lit route |
| Delay: amber, slower pulse | home Stage | Shows a delay before you read it | static amber route |
| Swap half-turn | planner | Confirms От and До traded places | instant swap |
| Next departures slide in | home planner | New information arrived under the form | 150 ms fade |
| Split-flap digits | times that change | Draws the eye to the number that changed | instant swap |
| Nav thread slides | top nav, dock | Shows where you are / where you point | instant move |
| Segmented / tab thumb slides | theme, filters, tabs | Shows the selection moved | instant move |
| Trip island morphs | under the nav | The pill becomes the card you tapped | instant |
| Route thread draws | stop timeline | Reads as "the journey, from here to there" | drawn |
| Scan verdict flood + ring / snap | scanner | One unmistakable moment at arm's length | static verdict |
| Seat lifts on hover | seat map | Says "this one is free, you can take it" | none |
| Button icon slides, press .97 | buttons | Tactile confirmation | none |
| Thread spinner | loading buttons | Work in progress without layout shift | static ring |
| Skeleton shimmer | loading lists | Shows something is coming, in the shape it will have | static |
| Page fade-and-lift (CSS) | every route | Softens the cut between pages; never hides SSR content | 150 ms fade |
| Sheet / palette rise | dialogs | Shows where the layer came from | 150 ms fade |
| Number ticker | prices | Shows the total changed and by how much; final value always in DOM | instant |

The QR code never moves.
