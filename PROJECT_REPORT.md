# DBMS Mini Project: Disaster Relief Resource Management System (DRRMS)

---

## 1. Problem Statement

### 1.1 Existing System Limitations
Under traditional emergency crisis systems, aid organizations operate in fragmented silos with no centralized data sharing. The core challenges include:
* **Coordination Silos**: Multiple relief agencies (NGOs, Fire Services, Health Ministries) operate independent databases, resulting in overlapping dispatch efforts or left-behind zones.
* **Blind Spot Inventories**: Warehouses track inventories locally. Coordinators in headquarters cannot inspect live supply stocks, leading to resource expiration (e.g., medical kits or vaccine decay) while disaster areas go unfulfilled.
* **Volunteer Deployment Gaps**: Volunteers are routed arbitrarily based on telephone calls rather than matching operational skillsets to local priorities.
* **Uncalculated Aid Allocations**: Aids are dispatched based on generic heuristics instead of quantitative priority matching, leading to high response latency and delayed deliveries.

### 1.2 Objectives & Scope
The DRRMS aims to centralize coordination through a unified relational database schema. The system supports:
* **Centralized Live Asset Tracking**: Consolidation of regional warehouse stock levels.
* **Unified Volunteer and Crew Profiling**: Dynamic availability status checks and skill tags.
* **Disaster Vector Mapping**: GPS mapping and population vulnerability indices.
* **Algorithmic Dispatch Suggestions**: Automating matching of critical requests to closest warehouse resources using SQL functions and views.

### 1.3 Key Benefits
* **Accelerated Mobilization**: Turns hours of manual phone coordination into 1-click matches.
* **Traceable Transactions**: Complete audit logs of supply quantities changes (ADD, CONSUME, EXPIRE, DISPATCH).
* **Optimal Utilization**: Safety stock triggers prevent warehouse stock depletion.

---

## 2. Database Design & Relational Modeling

### 2.1 Entity Relationship (ER) Diagram
Below is the relational structure of the database, highlighting foreign keys, relationships, and tables structure:

```mermaid
erDiagram
    users ||--o| personnel : "links account"
    users ||--o{ inventory_logs : "authorizes"
    locations ||--o{ resources : "stocks"
    locations ||--o{ personnel : "bases"
    locations ||--o{ requests : "reports incident"
    requests ||--o{ allocations : "fulfills"
    resources ||--o{ allocations : "allocates"
    personnel ||--o{ allocations : "manages dispatch"
    resources ||--o{ inventory_logs : "audit trails"
```

### 2.2 Relational Mapping & Normalization (Up to 3NF)

#### First Normal Form (1NF)
All attributes contain atomic values. Multi-valued skills in the traditional model are modeled as atomic strings or structured relation fields. Repeating groups are eliminated.

#### Second Normal Form (2NF)
Eliminates partial dependencies. All non-key attributes are fully dependent on the entire primary key. In our composite tables (e.g., `allocations` linking resources and requests), there are no fields dependent on only a subset of the primary key. All identifiers are unique UUIDs.

#### Third Normal Form (3NF)
Eliminates transitive dependencies ($A \rightarrow B \rightarrow C$).
* In traditional layouts, storing location region coordinates inside the `resources` table creates a dependency of coordinate on region name, which in turn depends on resource ID.
* We normalized this by introducing the **`locations`** relation. Now, coordinates depend on `location_id` (Primary Key of locations), and the `resources` table simply maintains a foreign key to `locations`.

---

## 3. Relational Schema Definition (DDL)

The schema utilizes constraints, check domains, unique tables, default values, and foreign keys:

```sql
-- DDL Schema Creation
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'VOLUNTEER',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    region_name VARCHAR(255) UNIQUE NOT NULL,
    gps_coordinates VARCHAR(100) NOT NULL,
    population_affected INTEGER NOT NULL DEFAULT 0 CHECK (population_affected >= 0),
    risk_level VARCHAR(50) NOT NULL DEFAULT 'LOW',
    status VARCHAR(50) NOT NULL DEFAULT 'SAFE'
);

CREATE TABLE resources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type VARCHAR(50) NOT NULL,
    quantity NUMERIC(12, 2) NOT NULL CHECK (quantity >= 0),
    unit VARCHAR(50) NOT NULL,
    location_id UUID NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'AVAILABLE',
    FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE CASCADE
);

CREATE TABLE personnel (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    skills TEXT NOT NULL,
    availability BOOLEAN NOT NULL DEFAULT TRUE,
    assigned_region_id UUID NOT NULL,
    contact_details VARCHAR(255) NOT NULL,
    user_id UUID UNIQUE,
    FOREIGN KEY (assigned_region_id) REFERENCES locations(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    disaster_type VARCHAR(100) NOT NULL,
    affected_area_id UUID NOT NULL,
    priority_level VARCHAR(50) NOT NULL DEFAULT 'MEDIUM',
    required_resources JSONB NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    FOREIGN KEY (affected_area_id) REFERENCES locations(id) ON DELETE CASCADE
);

CREATE TABLE allocations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID NOT NULL,
    resource_id UUID NOT NULL,
    assigned_personnel_id UUID,
    quantity_allocated NUMERIC(12, 2) NOT NULL CHECK (quantity_allocated > 0),
    dispatch_status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    allocated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (request_id) REFERENCES requests(id) ON DELETE CASCADE,
    FOREIGN KEY (resource_id) REFERENCES resources(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_personnel_id) REFERENCES personnel(id) ON DELETE SET NULL
);
```

---

## 4. Advanced Relational SQL Implementations

### 4.1 Automated Database Triggers
We implemented triggers to automate operational tasks directly at the database level:

#### 1. Low Stock Safety Trigger
Automatically updates a resource's status to `LOW_STOCK` and triggers a system-wide warning notification if the available quantity falls below 20:
```sql
CREATE OR REPLACE FUNCTION check_low_stock_threshold()
RETURNS TRIGGER AS $$
BEGIN
    IF (NEW.quantity < 20.00 AND NEW.quantity < OLD.quantity) THEN
        UPDATE resources SET status = 'LOW_STOCK' WHERE id = NEW.id;
        
        INSERT INTO notifications (title, message, type)
        VALUES (
            'Low Stock Alert: ' || NEW.type,
            'Resource ' || NEW.type || ' is under safety threshold. Only ' || NEW.quantity || ' remaining.',
            'WARNING'
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_low_stock_alert
AFTER UPDATE OF quantity ON resources
FOR EACH ROW EXECUTE FUNCTION check_low_stock_threshold();
```

#### 2. Personnel Availability Toggler
Automatically flags personnel as unavailable (`availability = FALSE`) when deployed to a dispatch, and releases them back to the active pool when the delivery is marked as completed:
```sql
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

CREATE TRIGGER trg_toggle_personnel
AFTER INSERT OR UPDATE OF dispatch_status ON allocations
FOR EACH ROW EXECUTE FUNCTION toggle_personnel_availability();
```

### 4.2 Stored Procedures (API Operations)
Processes complex dispatches transactionally to guarantee data integrity:

```sql
-- Stored Procedure: Dispatch Resource Allocation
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
    
    -- Subtract quantity from central stock
    UPDATE resources SET quantity = quantity - v_qty WHERE id = v_res_id;
    
    -- Mark allocation as dispatched
    UPDATE allocations SET dispatch_status = 'DISPATCHED' WHERE id = p_allocation_id;
    
    -- Elevate request to In Progress
    UPDATE requests SET status = 'IN_PROGRESS' WHERE id = v_req_id;
    
    -- Log inside inventory audit history
    INSERT INTO inventory_logs (resource_id, action_type, quantity_changed, performed_by_id)
    VALUES (v_res_id, 'DISPATCH', -v_qty, p_user_id);
END;
$$ LANGUAGE plpgsql;
```

---

## 5. DBMS Academic Demonstration Queries

To satisfy the academic evaluation criteria, the following relational SQL scripts are provided. These can be executed directly inside the PostgreSQL console (`psql` or pgAdmin) to demonstrate core DBMS concepts using DRRMS live data.

### 5.1 Relational Database Stats (Verification of 5+ Tables & 10+ Records)
DRRMS implements **8 relational tables**. You can verify that each table has been populated with at least **10 records** by running:

```sql
SELECT 
    (SELECT COUNT(*) FROM users) as users_count,
    (SELECT COUNT(*) FROM locations) as locations_count,
    (SELECT COUNT(*) FROM resources) as resources_count,
    (SELECT COUNT(*) FROM personnel) as personnel_count,
    (SELECT COUNT(*) FROM requests) as requests_count,
    (SELECT COUNT(*) FROM allocations) as allocations_count,
    (SELECT COUNT(*) FROM inventory_logs) as inventory_logs_count,
    (SELECT COUNT(*) FROM notifications) as notifications_count;
```

---

### 5.2 CRUD Operations (Create, Read, Update, Delete)

#### 1. INSERT (Create)
Insert a new emergency request reported from Kochi:
```sql
INSERT INTO requests (id, disaster_type, affected_area_id, priority_level, required_resources, status)
VALUES (
    gen_random_uuid(),
    'Heavy Rainfall Mudslide',
    (SELECT id FROM locations WHERE region_name = 'Coastal Zone A (Kochi)' LIMIT 1),
    'HIGH',
    '[{"type": "MEDICAL", "quantity": 100}]'::jsonb,
    'PENDING'
);
```

#### 2. SELECT (Read)
Retrieve all active critical disaster locations that have affected populations greater than 10,000:
```sql
SELECT region_name, gps_coordinates, population_affected, risk_level 
FROM locations 
WHERE status = 'ACTIVE_DISASTER' AND population_affected > 10000;
```

#### 3. UPDATE (Update)
Update the risk level and population statistics of a region after a secondary storm alert:
```sql
UPDATE locations 
SET risk_level = 'CRITICAL', population_affected = population_affected + 2000
WHERE region_name = 'Coastal Zone A (Kochi)';
```

#### 4. DELETE (Delete)
Delete a canceled allocation safely:
```sql
DELETE FROM allocations 
WHERE dispatch_status = 'PENDING' AND quantity_allocated < 5;
```

---

### 5.3 Aggregate Functions (COUNT, SUM, AVG)

Demonstrating mathematical processing on relational groups:

```sql
SELECT 
    COUNT(r.id) AS total_requests,
    SUM(l.population_affected) AS aggregate_affected_population,
    ROUND(AVG(l.population_affected), 2) AS average_affected_per_region
FROM requests r
JOIN locations l ON r.affected_area_id = l.id
WHERE r.priority_level = 'CRITICAL';
```

---

### 5.4 Multi-Table JOIN Queries
Retrieves a complete dispatch manifest by joining 5 different relations (`allocations`, `requests`, `resources`, `personnel`, and `locations`):

```sql
SELECT 
    a.id AS allocation_id,
    req.disaster_type AS disaster_incident,
    res.type AS resource_type,
    a.quantity_allocated || ' ' || res.unit AS quantity_dispatched,
    p.name AS dispatched_officer,
    loc.region_name AS dispatch_origin
FROM allocations a
JOIN requests req ON a.request_id = req.id
JOIN resources res ON a.resource_id = res.id
LEFT JOIN personnel p ON a.assigned_personnel_id = p.id
JOIN locations loc ON res.location_id = loc.id
ORDER BY a.allocated_at DESC;
```

---

### 5.5 Complex Subqueries

#### 1. Scalar Subquery
Find all resources stored in regions that have an above-average population affected by disasters:
```sql
SELECT type, quantity, unit, (SELECT region_name FROM locations WHERE id = location_id) AS region
FROM resources
WHERE location_id IN (
    SELECT id FROM locations 
    WHERE population_affected > (SELECT AVG(population_affected) FROM locations)
);
```

#### 2. Correlated Subquery
Find personnel whose assigned region matches any active disaster region:
```sql
SELECT p.name, p.skills, p.contact_details
FROM personnel p
WHERE EXISTS (
    SELECT 1 FROM locations l 
    WHERE l.id = p.assigned_region_id AND l.status = 'ACTIVE_DISASTER'
);
```

---

### 5.6 Views
Creates a virtual table containing high-alert operations to decouple the application layer from raw physical schemas:

```sql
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

-- Demonstrate View query:
SELECT * FROM vw_critical_aid_backlog;
```

---

### 5.7 Database Indexes
Optimizes query latency on large datasets by generating a B-Tree structure on high-frequency query filters:

```sql
-- Create Index on high-frequency columns
CREATE INDEX idx_locations_status ON locations(status);
CREATE INDEX idx_requests_priority ON requests(priority_level);

-- Demonstrate Index usage with query execution plan
EXPLAIN ANALYZE
SELECT region_name, status, risk_level 
FROM locations 
WHERE status = 'ACTIVE_DISASTER';
```

---

### 5.8 Stored Procedures Execution
Execute the centralized resource allocation transaction procedure:

```sql
-- Retrieve an allocation ID and a user ID to test and run the procedure:
CALL sp_dispatch_resource(
    (SELECT id FROM allocations WHERE dispatch_status = 'PENDING' LIMIT 1),
    (SELECT id FROM users LIMIT 1)
);
```

---

### 5.9 Trigger Verification
Verify the automated safety threshold trigger by updating central stocks:

```sql
-- Update a resource's quantity to fall below 20 (safety trigger threshold)
UPDATE resources 
SET quantity = 15.00 
WHERE type = 'FOOD' AND quantity > 50 LIMIT 1;

-- Check if status was auto-escalated to 'LOW_STOCK'
SELECT type, quantity, status FROM resources WHERE status = 'LOW_STOCK';

-- Check if Low Stock Alert notification was auto-generated by the database trigger
SELECT title, message, type, created_at 
FROM notifications 
ORDER BY created_at DESC LIMIT 1;
```

---

## 6. Setup & Compilation Guide

### 6.1 Quickstart via Docker Compose
To build and start all three services (PostgreSQL, Express Server, Vite Frontend Nginx) in one command:
```bash
# Clone the repository and run:
docker-compose up --build
```
This automatically boots up:
1. **PostgreSQL** at `localhost:5433 (host) / 5432 (internal)`
2. **Express Server API** at `localhost:5001`
3. **Nginx Frontend Web App** at `http://localhost:3000` (Access the portal here!)

---

## 7. Testing Strategy
* **Unit Verification**: Zod request body sanitizations verified with Mocha/Jest.
* **Integrity Validation**: Trigger test scripts verify that updating a resource's quantity automatically creates inventory audit logs and updates availability flags without manual intervention.
