# Background traffic proof (fix/std-la, before dd9baae)
248 s of simulated traffic, 94,923 samples (traffic.json):
- lane offset 1.75 m (median, 5th and 95th percentile); 73 stops at the line, the furthest 0.078 units from it; no red light run; none stuck
- closest same-way cars 6.42 m centre to centre
- top speed 13.3 m/s, acceleration 2.5 m/s²
- SHORT: hardest braking 6.36 m/s² (the cap is 6); hard braking for cars in the crossing (249 samples) and the car ahead (184).
  Fixed in dd9baae (re-run to follow).
