import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import User from '../src/models/User.js';
import Incident from '../src/models/Incident.js';

let mongoServer;
let app;

const TEST_JWT_SECRET = 'crisisconnect-jest-isolated-secret';

const generateAuthToken = (user) =>
  jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
      tokenVersion: user.tokenVersion ?? 0,
    },
    TEST_JWT_SECRET,
    { expiresIn: '1h' }
  );

describe('Incident Management Module — /api/incidents', () => {
  let citizenOne;
  let citizenTwo;
  let responderUser;
  let citizenOneToken;
  let citizenTwoToken;
  let responderToken;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = TEST_JWT_SECRET;
    delete process.env.GEMINI_API_KEY;
    delete process.env.OPENAI_API_KEY;

    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);

    app = createApp();
  });

  beforeEach(async () => {
    citizenOne = await User.create({
      name: 'Citizen Alpha',
      email: 'citizen.alpha@test.local',
      password: 'Password123!',
      role: 'citizen',
    });

    citizenTwo = await User.create({
      name: 'Citizen Beta',
      email: 'citizen.beta@test.local',
      password: 'Password123!',
      role: 'citizen',
    });

    responderUser = await User.create({
      name: 'Responder Gamma',
      email: 'responder.gamma@test.local',
      password: 'Password123!',
      role: 'responder',
    });

    citizenOneToken = generateAuthToken(citizenOne);
    citizenTwoToken = generateAuthToken(citizenTwo);
    responderToken = generateAuthToken(responderUser);
  });

  afterEach(async () => {
    await Incident.deleteMany({});
    await User.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  // Test Case 1: Successful incident creation with valid data
  it('1. creates a new incident successfully when authenticated with valid data', async () => {
    const payload = {
      title: 'Transformer Fire Near Sector 17',
      category: 'Fire',
      description: 'Heavy smoke and open flames spotted near the commercial substation.',
      severity: 'High',
      location: {
        address: 'Sector 17 Plaza, Chandigarh',
        latitude: 30.7415,
        longitude: 76.7821,
      },
    };

    const res = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${citizenOneToken}`)
      .send(payload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Emergency incident reported successfully');
    expect(res.body.incident).toBeDefined();
    expect(res.body.incident.incidentId).toMatch(/^INC-\d{4}-[A-Z0-9]{5}$/);
    expect(res.body.incident.title).toBe(payload.title);
    expect(res.body.incident.category).toBe(payload.category);
    expect(res.body.incident.severity).toBe(payload.severity);
    expect(res.body.incident.status).toBe('reported');
    expect(res.body.incident.aiClassification).toBeDefined();
    expect(res.body.incident.safetyRecommendations).toBeDefined();

    const storedIncident = await Incident.findById(res.body.incident.id);
    expect(storedIncident).not.toBeNull();
    expect(storedIncident.reportedBy.toString()).toBe(citizenOne._id.toString());
    expect(storedIncident.statusHistory).toHaveLength(1);
    expect(storedIncident.statusHistory[0].status).toBe('reported');
  });

  // Test Case 2: Incident creation failure when required fields are missing
  it('2. fails with 400 validation errors when required incident fields are missing', async () => {
    const incompletePayload = {
      title: '',
      description: '',
    };

    const res = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${citizenOneToken}`)
      .send(incompletePayload);

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Validation failed.');
    expect(res.body.errors).toEqual(
      expect.objectContaining({
        title: expect.any(String),
        category: expect.any(String),
        description: expect.any(String),
        severity: expect.any(String),
        location: expect.any(String),
      })
    );

    const countInDb = await Incident.countDocuments({});
    expect(countInDb).toBe(0);
  });

  // Test Case 3: Unauthorized access to incident submission
  it('3. rejects unauthenticated incident submission with 401', async () => {
    const payload = {
      title: 'Road Blockage After Landslide',
      category: 'Natural Disaster',
      description: 'Debris blocking both lanes of the hillside highway route.',
      severity: 'Medium',
      location: {
        address: 'Highway Km 14',
        latitude: 31.1048,
        longitude: 77.1734,
      },
    };

    const res = await request(app).post('/api/incidents').send(payload);

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Authentication required/i);

    const countInDb = await Incident.countDocuments({});
    expect(countInDb).toBe(0);
  });

  // Test Case 4: Citizen can retrieve only their own incidents
  it('4. returns only the authenticated citizen own incidents from GET /api/incidents/my', async () => {
    await Incident.create([
      {
        incidentId: 'INC-2026-OWN01',
        title: 'Citizen Alpha Water Main Burst',
        category: 'Other',
        description: 'Broken underground water main flooding residential street.',
        severity: 'Medium',
        location: { address: 'Street 4', latitude: 30.73, longitude: 76.77 },
        reportedBy: citizenOne._id,
        status: 'reported',
      },
      {
        incidentId: 'INC-2026-OTH02',
        title: 'Citizen Beta Highway Collision',
        category: 'Accident',
        description: 'Two-vehicle collision requiring traffic clearance.',
        severity: 'High',
        location: { address: 'Ring Road', latitude: 30.75, longitude: 76.79 },
        reportedBy: citizenTwo._id,
        status: 'reported',
      },
    ]);

    const res = await request(app)
      .get('/api/incidents/my')
      .set('Authorization', `Bearer ${citizenOneToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.count).toBe(1);
    expect(res.body.incidents).toHaveLength(1);
    expect(res.body.incidents[0].incidentId).toBe('INC-2026-OWN01');
    expect(res.body.incidents[0].reportedBy.toString()).toBe(citizenOne._id.toString());
  });

  // Test Case 5: Authorized responder can update an incident's status
  it('5. allows an authorized responder assigned to an incident to update its status', async () => {
    const incident = await Incident.create({
      incidentId: 'INC-2026-RSP01',
      title: 'Medical Emergency at Bus Terminal',
      category: 'Medical Emergency',
      description: 'Commuter collapsed on platform 2 requiring immediate medical aid.',
      severity: 'Critical',
      location: { address: 'Central Bus Terminal', latitude: 30.72, longitude: 76.76 },
      reportedBy: citizenOne._id,
      assignedTo: responderUser._id,
      assignedAt: new Date(),
      assignedBy: responderUser._id,
      status: 'assigned',
      statusHistory: [
        {
          status: 'reported',
          changedBy: citizenOne._id,
          note: 'Incident reported by citizen.',
        },
        {
          status: 'assigned',
          changedBy: responderUser._id,
          note: 'Responder claimed incident.',
        },
      ],
    });

    const res = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set('Authorization', `Bearer ${responderToken}`)
      .send({
        status: 'in_progress',
        note: 'Ambulance unit en route to platform 2.',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe("Incident status updated to 'in_progress'.");
    expect(res.body.incident.incidentId).toBe('INC-2026-RSP01');
    expect(res.body.incident.status).toBe('in_progress');

    const updatedInDb = await Incident.findById(incident._id);
    expect(updatedInDb.status).toBe('in_progress');
    expect(updatedInDb.statusHistory).toHaveLength(3);
    expect(updatedInDb.statusHistory[2].status).toBe('in_progress');
    expect(updatedInDb.statusHistory[2].note).toBe('Ambulance unit en route to platform 2.');
  });
});
