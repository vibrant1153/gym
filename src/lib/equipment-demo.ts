import {blankItem,categories,type Item} from "./equipment";
const stock:[string,number,string,string,string][]=[
 ["Treadmill",0,"Legs, Glutes","Indoor walking and running with adjustable pace.","Attach the safety clip. Start at walking speed and slow to a stop before stepping off."],
 ["Elliptical trainer",0,"Legs, Arms","Low-impact cardio with moving handles.","Hold the rails as you step onto the pedals. Move in smooth, even strides."],
 ["Stationary bike",0,"Quads, Glutes","Seated cycling with adjustable resistance.","Set saddle height for a slight bend at the bottom of each stroke. Pedal steadily."],
 ["Rowing machine",0,"Back, Legs, Arms","A sliding seat and flywheel for full-body conditioning.","Secure your feet, push with the legs, then draw the handle to your lower ribs. Reverse to return."],
 ["Stair climber",0,"Glutes, Quads, Calves","A rotating staircase for continuous climbing.","Start slowly, hold the rails for balance and place your feet fully on the steps."],
 ["Hex dumbbells",1,"Arms, Shoulders","Independent hand weights for curls, presses and rows.","Choose a manageable pair. Keep wrists straight and lower the weights with control."],
 ["Olympic barbell",1,"Back, Legs, Chest","A long bar for loaded compound movements.","Ask a coach to set rack height and safeties. Start with the empty bar and use a spotter when needed."],
 ["Bumper plates",1,"Legs, Back","Rubber-coated plates for loading a barbell.","Load both ends evenly on a supported bar and secure with collars."],
 ["Kettlebell",1,"Glutes, Core","A handled weight for carries and goblet squats.","Grip the handle securely. For a carry, stand tall and take short steps in a clear area."],
 ["Smith machine",2,"Legs, Chest","A bar guided by rails with adjustable stops.","Have a coach set the stops and show the locking mechanism before adding weight."],
 ["Squat rack",5,"Quads, Glutes, Core","A rack with adjustable hooks and safety supports.","Set the safety arms just below your squat depth. Practice unracking and returning an empty bar."],
 ["Leg press",2,"Quads, Glutes","A supported platform press for the lower body.","Keep your hips against the pad. Press through both feet without locking your knees."],
 ["Leg extension",2,"Quads","Seated knee extension with a padded roller.","Align your knee with the pivot, place the pad above the ankle and lift smoothly."],
 ["Lying leg curl",2,"Hamstrings","A prone machine for controlled knee flexion.","Align the pivot with your knees. Curl the roller up while keeping hips on the pad."],
 ["Chest press",2,"Chest, Triceps","A seated horizontal press with guided handles.","Adjust the seat so handles meet mid-chest. Press forward, then return slowly."],
 ["Shoulder press",2,"Shoulders, Triceps","A supported overhead pressing station.","Keep your back supported and press from shoulder height through a comfortable range."],
 ["Lat pulldown",3,"Back, Biceps","A vertical cable pull with thigh support.","Secure the thigh pad. Draw the bar toward your upper chest and return gradually."],
 ["Seated cable row",3,"Back, Biceps","A horizontal pulling station with foot braces.","Brace your feet and draw the handle to your torso without rocking backward."],
 ["Cable crossover",3,"Chest, Shoulders","Twin adjustable pulleys for standing cable work.","Set both stacks light and lock the pulleys. Bring the handles together with soft elbows."],
 ["Adjustable bench",4,"Chest, Shoulders","A padded bench with multiple incline settings.","Check the locking pin before sitting down. Plant both feet and keep the pad stable."],
 ["Flat bench",4,"Chest, Triceps","A level padded bench for supported exercises.","Set both feet flat and ask for a spotter before a loaded bench press."],
 ["Pull-up station",6,"Back, Arms","A high fixed bar for bodyweight pulling.","Use a stable step to reach the bar. Start with assisted reps and avoid swinging."],
 ["Battle ropes",6,"Shoulders, Core","A pair of heavy ropes for alternating waves.","Check the anchor, clear the area and make small alternating waves with knees soft."],
 ["Heavy bag",7,"Arms, Core","A hanging striking target for boxing drills.","Use wraps and gloves. Start with light straight punches under a coach’s guidance."]
];
export function demoItems():Item[]{
 return stock.map(([name,category,muscles,description,instructions],i)=>{
 const x=blankItem();
 x.slug=name.toLowerCase().replaceAll(" ","-");x.category=categories[category]!;
 x.photos=["/images/equipment/"+x.slug+".webp"];
 x.text.en={...x.text.en,name,muscles,description,instructions};
 x.quantity=[3,2,4,2,1,12,4,16,6,1,2,2][i]??1;
 return x;
 });
}
