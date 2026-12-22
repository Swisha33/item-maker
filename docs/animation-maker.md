# Animation maker: plan for the next step

Today a part can spin, swing, jump and so on by itself. The animation maker lets kids invent their own moves: put the part somewhere, take a "snapshot", move it, take another one, press play.

## How it works for a kid

1. Press **🎬 Animate**. A strip with pictures appears under the 3D view, like a comic.
2. Move, turn or resize parts, or bend the arms and legs of the dummy. Press **📸** and the pose is added to the strip.
3. Press **▶**. Item Maker fills in the movement between the pictures.
4. Drag a picture to change the order. Pull it wider to make it slower.
5. Pick when it plays: **always**, **when I walk**, **when I jump** or **when I click** (items in the hand).

Ready-made moves to start from: wing flap, wave, sword swing, tail wag, open and close, bounce, hello dance.

## Two parts, built one after the other

| | 1. Item animation | 2. Avatar animation |
|---|---|---|
| What moves | the parts and groups of the item | the arms, legs, body and head of the dummy |
| Saved in | the item itself (`state.anims`) | the same place, with body part names |
| In Roblox | the existing effects script moves the welds, nothing to upload | a `KeyframeSequence` that the maker publishes once in Studio and gets a number for |
| Difficulty for the kid | none, works right away | one extra step in Studio |

Part 1 comes first, because it works without uploading anything.

## Data

```js
anims: [{ id, name, when: 'always' | 'walk' | 'jump' | 'click', loop: true,
  frames: [{ t: 0.4, ease: 'smooth' | 'straight' | 'bounce',
             poses: { partOrGroupId: { pos: [x, y, z], rot: [x, y, z], scale: 1 } } }] }]
```

- Poses are stored relative to the place where the part was built. So the item can still be changed afterwards.
- A frame only holds the parts that differ, so undo and saving stay small.
- Turning is blended with quaternions, so parts take the short way round.

## Steps

1. **Player:** `sample(anim, time)` gives the pose of every part. It plugs into `motion()` in `js/app.js`, before spin and swing, so both can be combined.
2. **Strip:** add, copy, delete, reorder and stretch frames; a see-through "ghost" shows the frame before.
3. **Ready-made moves** and the choice of when they play. The walk, jump and dance test already in the app triggers them.
4. **Export:** the frames as a table in the effects script. Walk and jump come from `Humanoid`, click from `Tool.Activated`.
5. **Dummy poses:** colored rings on shoulders, hips, neck and waist. R15 also needs elbows and knees, which the dummy does not have yet.
6. **Avatar export** as `KeyframeSequence`, with a picture guide for publishing it in Studio.

## To decide before starting

- **Avatar animation at all?** It needs the publishing step in Studio. Suggestion: ship part 1 first and see whether it is missed.
- **Limits:** suggestion 12 frames and 10 seconds per animation, 4 animations per item. Enough for kids, and it keeps the script light.
- **Click on the server or on the player's side?** Suggestion: play it for everybody, so friends see the sword swing too.

## Done when

- A wing flap made in under a minute plays the same in Item Maker and in Roblox Studio.
- Old items open unchanged.
- Everything works by touch on a phone, in German and English.
