const mongoose = require("mongoose");
const supertest = require("supertest");
const app = require("../app");
const api = supertest(app);

const User = require("../models/userModel");
const Workout = require("../models/workoutModel");
const workouts = require("./data/workouts.js");

let token = null;
let initialWorkoutIds = [];

beforeAll(async () => {
  await User.deleteMany({});

  const result = await api
    .post("/api/user/signup")
    .send({ email: "mattiv@matti.fi", password: "R3g5T7#gh" });

  token = result.body.token;
});

describe("Workout API", () => {
  describe("when there are initially some workouts saved", () => {
    beforeEach(async () => {
      await Workout.deleteMany({});
      initialWorkoutIds = [];

      const first = await api
        .post("/api/workouts")
        .set("Authorization", "bearer " + token)
        .send(workouts[0]);

      const second = await api
        .post("/api/workouts")
        .set("Authorization", "bearer " + token)
        .send(workouts[1]);

      initialWorkoutIds.push(first.body._id, second.body._id);
    });

    it("should return workouts as JSON with status 200", async () => {
      const response = await api
        .get("/api/workouts")
        .set("Authorization", "bearer " + token)
        .expect(200)
        .expect("Content-Type", /application\/json/);

      expect(response.body).toHaveLength(2);
    });

    it("should allow creating a new workout successfully", async () => {
      const newWorkout = {
        title: "testworkout",
        reps: 10,
        load: 100,
      };

      const response = await api
        .post("/api/workouts")
        .set("Authorization", "bearer " + token)
        .send(newWorkout)
        .expect(201);

      expect(response.body.title).toBe(newWorkout.title);
      expect(response.body.reps).toBe(newWorkout.reps);
      expect(response.body.load).toBe(newWorkout.load);
    });

    it("should return a single workout by id", async () => {
      const workoutId = initialWorkoutIds[0];

      const response = await api
        .get(`/api/workouts/${workoutId}`)
        .set("Authorization", "bearer " + token)
        .expect(200)
        .expect("Content-Type", /application\/json/);

      expect(response.body._id).toBe(workoutId);
      expect(response.body.title).toBe(workouts[0].title);
    });

    it("should update an existing workout", async () => {
      const workoutId = initialWorkoutIds[0];

      const updatedFields = {
        title: "Updated test workout",
        reps: 99,
        load: 999,
      };

      const response = await api
        .patch(`/api/workouts/${workoutId}`)
        .set("Authorization", "bearer " + token)
        .send(updatedFields)
        .expect(200)
        .expect("Content-Type", /application\/json/);

      expect(response.body._id).toBe(workoutId);
      expect(response.body.title).toBe(updatedFields.title);
      expect(response.body.reps).toBe(updatedFields.reps);
      expect(response.body.load).toBe(updatedFields.load);
    });

    it("should delete an existing workout", async () => {
      const workoutId = initialWorkoutIds[0];

      const deleteResponse = await api
        .delete(`/api/workouts/${workoutId}`)
        .set("Authorization", "bearer " + token)
        .expect(200);

      if (deleteResponse.body && deleteResponse.body._id) {
        expect(deleteResponse.body._id).toBe(workoutId);
      }

      const workoutsAfterDelete = await api
        .get("/api/workouts")
        .set("Authorization", "bearer " + token)
        .expect(200);

      const ids = workoutsAfterDelete.body.map((w) => w._id);
      expect(ids).not.toContain(workoutId);
      expect(workoutsAfterDelete.body).toHaveLength(1);
    });
  });
});

afterAll(async () => {
  await mongoose.connection.close();
});
