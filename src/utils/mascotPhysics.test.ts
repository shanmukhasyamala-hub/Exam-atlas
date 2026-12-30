import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampFetchPosition,
  clampMascotPosition,
  computeCurvedDragWaypoints,
  computeMascotMotionStyle,
  pickSafeWanderSpot,
} from './mascotPhysics';

test('clampMascotPosition keeps puppy inside viewport padding and below navbar', () => {
  const topLeft = clampMascotPosition(-40, -10, 1440, 900);
  assert.equal(topLeft.x, 16);
  assert.equal(topLeft.y, 72);

  const bottomRight = clampMascotPosition(2000, 1500, 1440, 900, 92, 98, 16);
  assert.equal(bottomRight.x, 1440 - 92 - 16);
  assert.equal(bottomRight.y, 900 - 98 - 16);
});

test('clampFetchPosition allows puppy to reach navbar tabs while remaining on screen', () => {
  const topTab = clampFetchPosition(520, 12, 1440, 900);
  assert.equal(topTab.x, 520);
  assert.equal(topTab.y, 12);

  const clampedTop = clampFetchPosition(-20, -5, 390, 844);
  assert.equal(clampedTop.x, 10);
  assert.equal(clampedTop.y, 10);
});

test('computeMascotMotionStyle flips facing direction and shrinks shadow during jump/walk', () => {
  const walkingLeft = computeMascotMotionStyle(-120, 'walking', 0.25, 'right');
  assert.equal(walkingLeft.facing, 'left');
  assert.ok(walkingLeft.hopY < 0, 'walking mid-stride should lift vertically');
  assert.ok(walkingLeft.shadowScaleX < 1, 'ground shadow should shrink while airborne');
  assert.ok(walkingLeft.rotateY < 0, '3D perspective lean should angle toward travel direction');

  const pullingRight = computeMascotMotionStyle(95, 'pulling', 0.25, 'left');
  assert.equal(pullingRight.facing, 'right');
  assert.ok(pullingRight.rotateY > 0);
  assert.ok(pullingRight.rotateZ < 0, 'pulling leans back slightly with effort');
});

test('computeCurvedDragWaypoints creates smooth arc from start to destination', () => {
  const path = computeCurvedDragWaypoints({ x: 800, y: 500 }, { x: 600, y: 20 }, 10);
  assert.equal(path.length, 11);
  assert.deepEqual(path[0], { x: 800, y: 500 });
  assert.deepEqual(path[10], { x: 600, y: 20 });
  // Midpoint should curve smoothly away from linear midpoint
  const linearMidY = (500 + 20) / 2;
  assert.notEqual(path[5].y, linearMidY);
});

test('pickSafeWanderSpot chooses a valid in-bounds coordinate distinct from current spot', () => {
  const current = { x: 1320, y: 780 };
  const next = pickSafeWanderSpot(current, 1440, 900, 0.42);
  assert.ok(next.x >= 22 && next.x <= 1440 - 92 - 22);
  assert.ok(next.y >= 72 && next.y <= 900 - 98 - 22);
  assert.ok(Math.hypot(next.x - current.x, next.y - current.y) > 80);
});
