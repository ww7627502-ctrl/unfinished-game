// Local coordinates measured on the sloping letter desk, in collision grid units.
export function desk(x,z){
 const u=x-660.7,v=z-242.3
 if(Math.abs(u*.979+v*.201)>82.8||Math.abs(v*.979-u*.201)>36.2)return 0
 return 41.12+.0104*u-.0038*v
}
// Seat each prop on the tabletop including the far corners of the open books.
export const offsets={25:2.8,26:2.45,29:.18,31:.87,35:1.98,36:.28,37:.51,38:2.38,39:1.95,165:1.44,185:.74,186:.4,188:-7.17}
