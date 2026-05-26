import { PrismaClient, Role, RiskLevel, DisasterStatus, ResourceType, ResourceStatus, PriorityLevel, RequestStatus, DispatchStatus, ActionType, NotificationType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting seed process...');

  // 1. Clean existing tables in order
  console.log('Cleaning existing tables...');
  await prisma.notification.deleteMany({});
  await prisma.inventoryLog.deleteMany({});
  await prisma.allocation.deleteMany({});
  await prisma.request.deleteMany({});
  await prisma.personnel.deleteMany({});
  await prisma.resource.deleteMany({});
  await prisma.location.deleteMany({});
  await prisma.user.deleteMany({});

  // 2. Hash default password
  const hashedPassword = await bcrypt.hash('password123', 10);

  // 3. Seed Users (10 Records)
  console.log('Seeding Users...');
  const users = await Promise.all([
    prisma.user.create({
      data: { name: 'Dr. Tarun J', email: 'admin@drrms.org', password: hashedPassword, role: Role.ADMIN }
    }),
    prisma.user.create({
      data: { name: 'Sarah Connor', email: 'sarah@drrms.org', password: hashedPassword, role: Role.COORDINATOR }
    }),
    prisma.user.create({
      data: { name: 'John Doe', email: 'john@drrms.org', password: hashedPassword, role: Role.COORDINATOR }
    }),
    prisma.user.create({
      data: { name: 'Marcus Aurelius', email: 'marcus@drrms.org', password: hashedPassword, role: Role.FIELD_OFFICER }
    }),
    prisma.user.create({
      data: { name: 'Jane Smith', email: 'jane@drrms.org', password: hashedPassword, role: Role.FIELD_OFFICER }
    }),
    prisma.user.create({
      data: { name: 'David Lee', email: 'david@drrms.org', password: hashedPassword, role: Role.FIELD_OFFICER }
    }),
    prisma.user.create({
      data: { name: 'Emily Davis', email: 'emily@drrms.org', password: hashedPassword, role: Role.VOLUNTEER }
    }),
    prisma.user.create({
      data: { name: 'Michael Brown', email: 'michael@drrms.org', password: hashedPassword, role: Role.VOLUNTEER }
    }),
    prisma.user.create({
      data: { name: 'Sophia Wilson', email: 'sophia@drrms.org', password: hashedPassword, role: Role.VOLUNTEER }
    }),
    prisma.user.create({
      data: { name: 'Robert Miller', email: 'robert@drrms.org', password: hashedPassword, role: Role.VOLUNTEER }
    })
  ]);

  // 4. Seed Locations (10 Records)
  console.log('Seeding Locations...');
  const locations = await Promise.all([
    prisma.location.create({
      data: { regionName: 'Coastal Zone A (Kochi)', gpsCoordinates: '9.9312, 76.2673', populationAffected: 15000, riskLevel: RiskLevel.HIGH, status: DisasterStatus.ACTIVE_DISASTER }
    }),
    prisma.location.create({
      data: { regionName: 'Hilly District B (Wayanad)', gpsCoordinates: '11.6854, 76.1320', populationAffected: 5000, riskLevel: RiskLevel.CRITICAL, status: DisasterStatus.ACTIVE_DISASTER }
    }),
    prisma.location.create({
      data: { regionName: 'Metro Hub C (Chennai)', gpsCoordinates: '13.0827, 80.2707', populationAffected: 25000, riskLevel: RiskLevel.MEDIUM, status: DisasterStatus.WARNING }
    }),
    prisma.location.create({
      data: { regionName: 'Valley Basin D (Assam)', gpsCoordinates: '26.1445, 91.7362', populationAffected: 42000, riskLevel: RiskLevel.CRITICAL, status: DisasterStatus.ACTIVE_DISASTER }
    }),
    prisma.location.create({
      data: { regionName: 'Western Plains E (Gujarat)', gpsCoordinates: '23.0225, 72.5714', populationAffected: 0, riskLevel: RiskLevel.LOW, status: DisasterStatus.SAFE }
    }),
    prisma.location.create({
      data: { regionName: 'Southern Delta F (Delta)', gpsCoordinates: '10.7867, 79.1378', populationAffected: 8000, riskLevel: RiskLevel.HIGH, status: DisasterStatus.ACTIVE_DISASTER }
    }),
    prisma.location.create({
      data: { regionName: 'Mountain Slope G (Shimla)', gpsCoordinates: '31.1048, 77.1734', populationAffected: 1200, riskLevel: RiskLevel.MEDIUM, status: DisasterStatus.WARNING }
    }),
    prisma.location.create({
      data: { regionName: 'Eastern Ghats H (Odisha)', gpsCoordinates: '20.2961, 85.8245', populationAffected: 35000, riskLevel: RiskLevel.CRITICAL, status: DisasterStatus.ACTIVE_DISASTER }
    }),
    prisma.location.create({
      data: { regionName: 'Central Plains I (Bhopal)', gpsCoordinates: '23.2599, 77.4126', populationAffected: 0, riskLevel: RiskLevel.LOW, status: DisasterStatus.SAFE }
    }),
    prisma.location.create({
      data: { regionName: 'Northern Plains J (Uttarakhand)', gpsCoordinates: '30.0668, 79.0193', populationAffected: 6500, riskLevel: RiskLevel.HIGH, status: DisasterStatus.WARNING }
    })
  ]);

  // 5. Seed Resources (10 Records)
  console.log('Seeding Resources...');
  const resources = await Promise.all([
    prisma.resource.create({
      data: { type: ResourceType.FOOD, quantity: 1500, unit: 'Rations', locationId: locations[4].id, status: ResourceStatus.AVAILABLE }
    }),
    prisma.resource.create({
      data: { type: ResourceType.WATER, quantity: 5000, unit: 'Liters', locationId: locations[4].id, status: ResourceStatus.AVAILABLE }
    }),
    prisma.resource.create({
      data: { type: ResourceType.MEDICAL, quantity: 450, unit: 'Kits', locationId: locations[8].id, status: ResourceStatus.AVAILABLE }
    }),
    prisma.resource.create({
      data: { type: ResourceType.SHELTER, quantity: 120, unit: 'Tents', locationId: locations[8].id, status: ResourceStatus.AVAILABLE }
    }),
    prisma.resource.create({
      data: { type: ResourceType.CLOTHING, quantity: 1800, unit: 'Sets', locationId: locations[4].id, status: ResourceStatus.AVAILABLE }
    }),
    prisma.resource.create({
      data: { type: ResourceType.VEHICLE, quantity: 15, unit: 'Trucks', locationId: locations[8].id, status: ResourceStatus.AVAILABLE }
    }),
    prisma.resource.create({
      data: { type: ResourceType.TOOLS, quantity: 300, unit: 'Shovels', locationId: locations[4].id, status: ResourceStatus.AVAILABLE }
    }),
    prisma.resource.create({
      data: { type: ResourceType.FOOD, quantity: 18, unit: 'Low Stock Rations', locationId: locations[0].id, status: ResourceStatus.LOW_STOCK }
    }),
    prisma.resource.create({
      data: { type: ResourceType.MEDICAL, quantity: 12, unit: 'Emergency Kits', locationId: locations[1].id, status: ResourceStatus.LOW_STOCK }
    }),
    prisma.resource.create({
      data: { type: ResourceType.WATER, quantity: 8000, unit: 'Liters', locationId: locations[8].id, status: ResourceStatus.AVAILABLE }
    })
  ]);

  // 6. Seed Personnel (10 Records)
  console.log('Seeding Personnel...');
  const personnel = await Promise.all([
    prisma.personnel.create({
      data: { name: 'Marcus Aurelius', skills: 'First Aid, Search & Rescue, Team Management', assignedRegionId: locations[0].id, contactDetails: '+91-9876543210', userId: users[3].id, availability: true }
    }),
    prisma.personnel.create({
      data: { name: 'Jane Smith', skills: 'Trauma Nursing, Critical Care', assignedRegionId: locations[1].id, contactDetails: '+91-9876543211', userId: users[4].id, availability: true }
    }),
    prisma.personnel.create({
      data: { name: 'David Lee', skills: 'Heavy Machinery Driving, Logistics Coordination', assignedRegionId: locations[2].id, contactDetails: '+91-9876543212', userId: users[5].id, availability: true }
    }),
    prisma.personnel.create({
      data: { name: 'Emily Davis', skills: 'Food Distribution, Database Entry', assignedRegionId: locations[0].id, contactDetails: '+91-9876543213', userId: users[6].id, availability: true }
    }),
    prisma.personnel.create({
      data: { name: 'Michael Brown', skills: 'Temporary Shelter Construction', assignedRegionId: locations[1].id, contactDetails: '+91-9876543214', userId: users[7].id, availability: true }
    }),
    prisma.personnel.create({
      data: { name: 'Sophia Wilson', skills: 'Psychological counseling, Child Care', assignedRegionId: locations[3].id, contactDetails: '+91-9876543215', userId: users[8].id, availability: true }
    }),
    prisma.personnel.create({
      data: { name: 'Robert Miller', skills: 'Water Purification Operations', assignedRegionId: locations[3].id, contactDetails: '+91-9876543216', userId: users[9].id, availability: true }
    }),
    prisma.personnel.create({
      data: { name: 'Alice Green', skills: 'Radio Operations, Communications Specialist', assignedRegionId: locations[7].id, contactDetails: '+91-9876543217', availability: true }
    }),
    prisma.personnel.create({
      data: { name: 'Bob White', skills: 'Flood Rescue, Swimming Operations', assignedRegionId: locations[7].id, contactDetails: '+91-9876543218', availability: true }
    }),
    prisma.personnel.create({
      data: { name: 'Charlie Black', skills: 'Civil Engineering, Debris Clearance', assignedRegionId: locations[9].id, contactDetails: '+91-9876543219', availability: true }
    })
  ]);

  // 7. Seed Requests (10 Records)
  console.log('Seeding Requests...');
  const requests = await Promise.all([
    prisma.request.create({
      data: {
        disasterType: 'Flash Flood Rescue & Rehabilitation',
        affectedAreaId: locations[0].id,
        priorityLevel: PriorityLevel.CRITICAL,
        requiredResources: [
          { type: ResourceType.FOOD, quantity: 200 },
          { type: ResourceType.WATER, quantity: 1000 },
          { type: ResourceType.MEDICAL, quantity: 50 }
        ],
        status: RequestStatus.PENDING
      }
    }),
    prisma.request.create({
      data: {
        disasterType: 'Landslide Debris Clearance & Shelter Creation',
        affectedAreaId: locations[1].id,
        priorityLevel: PriorityLevel.HIGH,
        requiredResources: [
          { type: ResourceType.SHELTER, quantity: 30 },
          { type: ResourceType.TOOLS, quantity: 50 },
          { type: ResourceType.VEHICLE, quantity: 2 }
        ],
        status: RequestStatus.PENDING
      }
    }),
    prisma.request.create({
      data: {
        disasterType: 'Cyclone Devastation Assistance',
        affectedAreaId: locations[7].id,
        priorityLevel: PriorityLevel.CRITICAL,
        requiredResources: [
          { type: ResourceType.FOOD, quantity: 1000 },
          { type: ResourceType.WATER, quantity: 5000 },
          { type: ResourceType.MEDICAL, quantity: 150 },
          { type: ResourceType.SHELTER, quantity: 80 }
        ],
        status: RequestStatus.IN_PROGRESS
      }
    }),
    prisma.request.create({
      data: {
        disasterType: 'Urban Flooding Response',
        affectedAreaId: locations[2].id,
        priorityLevel: PriorityLevel.MEDIUM,
        requiredResources: [
          { type: ResourceType.WATER, quantity: 2000 },
          { type: ResourceType.CLOTHING, quantity: 200 }
        ],
        status: RequestStatus.PENDING
      }
    }),
    prisma.request.create({
      data: {
        disasterType: 'River Overflow Disaster',
        affectedAreaId: locations[3].id,
        priorityLevel: PriorityLevel.CRITICAL,
        requiredResources: [
          { type: ResourceType.FOOD, quantity: 800 },
          { type: ResourceType.WATER, quantity: 3000 }
        ],
        status: RequestStatus.APPROVED
      }
    }),
    prisma.request.create({
      data: {
        disasterType: 'Coastal Inundation Relief',
        affectedAreaId: locations[5].id,
        priorityLevel: PriorityLevel.HIGH,
        requiredResources: [
          { type: ResourceType.FOOD, quantity: 500 },
          { type: ResourceType.CLOTHING, quantity: 300 }
        ],
        status: RequestStatus.PENDING
      }
    }),
    prisma.request.create({
      data: {
        disasterType: 'Mountain Avalanche Trapped Victims',
        affectedAreaId: locations[6].id,
        priorityLevel: PriorityLevel.HIGH,
        requiredResources: [
          { type: ResourceType.MEDICAL, quantity: 20 },
          { type: ResourceType.SHELTER, quantity: 10 }
        ],
        status: RequestStatus.PENDING
      }
    }),
    prisma.request.create({
      data: {
        disasterType: 'Severe Drought Water Scarcity Support',
        affectedAreaId: locations[9].id,
        priorityLevel: PriorityLevel.MEDIUM,
        requiredResources: [
          { type: ResourceType.WATER, quantity: 10000 }
        ],
        status: RequestStatus.PENDING
      }
    }),
    prisma.request.create({
      data: {
        disasterType: 'Cloudburst Mudslide Relief',
        affectedAreaId: locations[1].id,
        priorityLevel: PriorityLevel.CRITICAL,
        requiredResources: [
          { type: ResourceType.MEDICAL, quantity: 100 },
          { type: ResourceType.FOOD, quantity: 500 }
        ],
        status: RequestStatus.FULFILLED
      }
    }),
    prisma.request.create({
      data: {
        disasterType: 'Tsunami Coast Rehabilitation Phase 1',
        affectedAreaId: locations[7].id,
        priorityLevel: PriorityLevel.LOW,
        requiredResources: [
          { type: ResourceType.TOOLS, quantity: 100 }
        ],
        status: RequestStatus.CANCELLED
      }
    })
  ]);

  // 8. Seed Allocations (10 Records)
  console.log('Seeding Allocations...');
  const allocations = await Promise.all([
    prisma.allocation.create({
      data: { requestId: requests[2].id, resourceId: resources[0].id, assignedPersonnelId: personnel[7].id, quantityAllocated: 500, dispatchStatus: DispatchStatus.DISPATCHED }
    }),
    prisma.allocation.create({
      data: { requestId: requests[2].id, resourceId: resources[1].id, assignedPersonnelId: personnel[8].id, quantityAllocated: 2500, dispatchStatus: DispatchStatus.DISPATCHED }
    }),
    prisma.allocation.create({
      data: { requestId: requests[4].id, resourceId: resources[0].id, assignedPersonnelId: personnel[5].id, quantityAllocated: 400, dispatchStatus: DispatchStatus.PENDING }
    }),
    prisma.allocation.create({
      data: { requestId: requests[4].id, resourceId: resources[1].id, assignedPersonnelId: personnel[6].id, quantityAllocated: 1500, dispatchStatus: DispatchStatus.PENDING }
    }),
    prisma.allocation.create({
      data: { requestId: requests[8].id, resourceId: resources[2].id, assignedPersonnelId: personnel[1].id, quantityAllocated: 100, dispatchStatus: DispatchStatus.DELIVERED }
    }),
    prisma.allocation.create({
      data: { requestId: requests[8].id, resourceId: resources[0].id, assignedPersonnelId: personnel[4].id, quantityAllocated: 500, dispatchStatus: DispatchStatus.DELIVERED }
    }),
    prisma.allocation.create({
      data: { requestId: requests[0].id, resourceId: resources[7].id, assignedPersonnelId: personnel[0].id, quantityAllocated: 15, dispatchStatus: DispatchStatus.PENDING }
    }),
    prisma.allocation.create({
      data: { requestId: requests[1].id, resourceId: resources[3].id, assignedPersonnelId: personnel[2].id, quantityAllocated: 20, dispatchStatus: DispatchStatus.PENDING }
    }),
    prisma.allocation.create({
      data: { requestId: requests[1].id, resourceId: resources[5].id, assignedPersonnelId: personnel[9].id, quantityAllocated: 2, dispatchStatus: DispatchStatus.PENDING }
    }),
    prisma.allocation.create({
      data: { requestId: requests[6].id, resourceId: resources[2].id, assignedPersonnelId: personnel[3].id, quantityAllocated: 10, dispatchStatus: DispatchStatus.PENDING }
    })
  ]);

  // 9. Seed InventoryLogs (10 Records)
  console.log('Seeding Inventory Logs...');
  await Promise.all([
    prisma.inventoryLog.create({
      data: { resourceId: resources[0].id, actionType: ActionType.ADD, quantityChanged: 1500, performedById: users[0].id }
    }),
    prisma.inventoryLog.create({
      data: { resourceId: resources[1].id, actionType: ActionType.ADD, quantityChanged: 5000, performedById: users[0].id }
    }),
    prisma.inventoryLog.create({
      data: { resourceId: resources[2].id, actionType: ActionType.ADD, quantityChanged: 450, performedById: users[1].id }
    }),
    prisma.inventoryLog.create({
      data: { resourceId: resources[3].id, actionType: ActionType.ADD, quantityChanged: 120, performedById: users[1].id }
    }),
    prisma.inventoryLog.create({
      data: { resourceId: resources[4].id, actionType: ActionType.ADD, quantityChanged: 1800, performedById: users[0].id }
    }),
    prisma.inventoryLog.create({
      data: { resourceId: resources[0].id, actionType: ActionType.DISPATCH, quantityChanged: -500, performedById: users[1].id }
    }),
    prisma.inventoryLog.create({
      data: { resourceId: resources[1].id, actionType: ActionType.DISPATCH, quantityChanged: -2500, performedById: users[1].id }
    }),
    prisma.inventoryLog.create({
      data: { resourceId: resources[2].id, actionType: ActionType.CONSUME, quantityChanged: -100, performedById: users[2].id }
    }),
    prisma.inventoryLog.create({
      data: { resourceId: resources[0].id, actionType: ActionType.CONSUME, quantityChanged: -500, performedById: users[2].id }
    }),
    prisma.inventoryLog.create({
      data: { resourceId: resources[7].id, actionType: ActionType.UPDATE, quantityChanged: 18, performedById: users[0].id }
    })
  ]);

  // 10. Seed Notifications (10 Records)
  console.log('Seeding Notifications...');
  await Promise.all([
    prisma.notification.create({
      data: { title: 'Emergency Alert Kochi', message: 'Flash flood rescue requests received from Coastal Zone Kochi.', type: NotificationType.ALERT }
    }),
    prisma.notification.create({
      data: { title: 'Landslide Warning Wayanad', message: 'Heavy landslide reported in Wayanad hills. Rescue teams dispatched.', type: NotificationType.ALERT }
    }),
    prisma.notification.create({
      data: { title: 'Low Stock Level Alert', message: 'Low Stock Alert: FOOD (Low Stock Rations) is under threshold (18 Rations remaining) in Coastal Zone A.', type: NotificationType.WARNING }
    }),
    prisma.notification.create({
      data: { title: 'Low Stock Level Alert', message: 'Low Stock Alert: MEDICAL (Emergency Kits) is under threshold (12 Kits remaining) in Wayanad District.', type: NotificationType.WARNING }
    }),
    prisma.notification.create({
      data: { title: 'Volunteer Deployment', message: 'Volunteer Emily Davis deployed to Kochi region for food supply routing.', type: NotificationType.INFO, userId: users[6].id }
    }),
    prisma.notification.create({
      data: { title: 'System Upgraded Successfully', message: 'Disaster Relief system database migrated to 3NF relational layout successfully.', type: NotificationType.INFO }
    }),
    prisma.notification.create({
      data: { title: 'Resource Registered', message: 'New 8000 Liters of water registered in central warehouse successfully.', type: NotificationType.INFO, userId: users[0].id }
    }),
    prisma.notification.create({
      data: { title: 'Cyclone Alert Odisha', message: 'Odisha coastal areas expected to experience high winds. High priority warning active.', type: NotificationType.ALERT }
    }),
    prisma.notification.create({
      data: { title: 'Assam Flood Status Updated', message: 'Valley Basin D in Assam status elevated to CRITICAL active disaster.', type: NotificationType.ALERT }
    }),
    prisma.notification.create({
      data: { title: 'System Notification Rules Updated', message: 'Low stock alerts thresholds configured to 20 units.', type: NotificationType.INFO, userId: users[0].id }
    })
  ]);

  // 11. Create Views, Indexes, Procedures, and Triggers directly in PostgreSQL
  console.log('Creating Views, Indexes, Stored Procedures, and Database Triggers...');

  // Create Low Stock safety trigger function & trigger
  await prisma.$executeRawUnsafe(`
    CREATE OR REPLACE FUNCTION check_low_stock_threshold()
    RETURNS TRIGGER AS $$
    BEGIN
        IF (NEW.quantity < 20.00) THEN
            NEW.status := 'LOW_STOCK';
        ELSIF (NEW.quantity >= 20.00 AND TG_OP = 'UPDATE' AND OLD.status::text = 'LOW_STOCK') THEN
            NEW.status := 'AVAILABLE';
        END IF;

        -- Insert warning notification only when quantity slips under threshold
        IF (NEW.quantity < 20.00 AND (TG_OP = 'INSERT' OR OLD.quantity >= 20.00)) THEN
            INSERT INTO notifications (id, title, message, type, is_read, created_at)
            VALUES (
                gen_random_uuid(),
                'Low Stock Alert: ' || NEW.type,
                'Resource ' || NEW.type || ' is under safety threshold. Only ' || NEW.quantity || ' remaining.',
                'WARNING',
                FALSE,
                CURRENT_TIMESTAMP
            );
        END IF;
        
        RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
  `);

  await prisma.$executeRawUnsafe(`DROP TRIGGER IF EXISTS trg_low_stock_alert ON resources;`);
  await prisma.$executeRawUnsafe(`
    CREATE TRIGGER trg_low_stock_alert
    BEFORE INSERT OR UPDATE OF quantity ON resources
    FOR EACH ROW EXECUTE FUNCTION check_low_stock_threshold();
  `);

  // Create Personnel Availability trigger function & trigger
  await prisma.$executeRawUnsafe(`
    CREATE OR REPLACE FUNCTION toggle_personnel_availability()
    RETURNS TRIGGER AS $$
    BEGIN
        IF (NEW.dispatch_status IN ('PENDING', 'DISPATCHED') AND NEW.assigned_personnel_id IS NOT NULL) THEN
            UPDATE personnel SET availability = FALSE WHERE id = NEW.assigned_personnel_id;
        ELSIF (NEW.dispatch_status = 'DELIVERED' AND NEW.assigned_personnel_id IS NOT NULL) THEN
            UPDATE personnel SET availability = TRUE WHERE id = NEW.assigned_personnel_id;
        END IF;
        RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
  `);

  await prisma.$executeRawUnsafe(`DROP TRIGGER IF EXISTS trg_toggle_personnel ON allocations;`);
  await prisma.$executeRawUnsafe(`
    CREATE TRIGGER trg_toggle_personnel
    AFTER INSERT OR UPDATE OF dispatch_status ON allocations
    FOR EACH ROW EXECUTE FUNCTION toggle_personnel_availability();
  `);

  // Create Stored Procedure
  await prisma.$executeRawUnsafe(`
    CREATE OR REPLACE PROCEDURE sp_dispatch_resource(
        p_allocation_id UUID,
        p_user_id UUID
    ) AS $$
    DECLARE
        v_res_id UUID;
        v_qty NUMERIC(12, 2);
        v_req_id UUID;
    BEGIN
        -- Fetch details
        SELECT resource_id, quantity_allocated, request_id INTO v_res_id, v_qty, v_req_id
        FROM allocations WHERE id = p_allocation_id;
        
        -- Subtract quantity from central Central stock
        UPDATE resources SET quantity = quantity - v_qty WHERE id = v_res_id;
        
        -- Mark allocation as dispatched
        UPDATE allocations SET dispatch_status = 'DISPATCHED' WHERE id = p_allocation_id;
        
        -- Elevate request to In Progress
        UPDATE requests SET status = 'IN_PROGRESS' WHERE id = v_req_id;
        
        -- Log inside inventory audit history
        INSERT INTO inventory_logs (id, resource_id, action_type, quantity_changed, performed_by_id, logged_at)
        VALUES (gen_random_uuid(), v_res_id, 'DISPATCH', -v_qty, p_user_id, CURRENT_TIMESTAMP);
    END;
    $$ LANGUAGE plpgsql;
  `);

  // Create Views
  await prisma.$executeRawUnsafe(`
    CREATE OR REPLACE VIEW vw_critical_aid_backlog AS
    SELECT 
        req.id AS request_id,
        req.disaster_type,
        l.region_name AS affected_region,
        req.priority_level,
        req.status AS request_status
    FROM requests req
    JOIN locations l ON req.affected_area_id = l.id
    WHERE req.priority_level IN ('HIGH', 'CRITICAL') AND req.status = 'PENDING';
  `);

  // Create Indexes
  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS idx_locations_status ON locations(status);
  `);
  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS idx_requests_priority ON requests(priority_level);
  `);

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Error during seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
