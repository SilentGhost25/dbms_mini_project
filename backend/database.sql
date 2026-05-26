-- =========================================================================
-- DISASTER RELIEF RESOURCE MANAGEMENT SYSTEM (DRRMS) - DATABASE DDL SCHEMA
-- Academic DBMS Mini Project - PostgreSQL
-- Fully Normalized up to 3NF with Constraints, Triggers, Procedures & Views
-- =========================================================================

-- 1. Create Enums/Types
CREATE TYPE role_type AS ENUM ('ADMIN', 'COORDINATOR', 'FIELD_OFFICER', 'VOLUNTEER');
CREATE TYPE risk_level_type AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
CREATE TYPE disaster_status_type AS ENUM ('SAFE', 'WARNING', 'ACTIVE_DISASTER');
CREATE TYPE resource_type_enum AS ENUM ('FOOD', 'WATER', 'MEDICAL', 'SHELTER', 'CLOTHING', 'PERSONNEL', 'VEHICLE', 'TOOLS');
CREATE TYPE resource_status_type AS ENUM ('AVAILABLE', 'ALLOCATED', 'EXPIRED', 'LOW_STOCK');
CREATE TYPE priority_level_type AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
CREATE TYPE request_status_type AS ENUM ('PENDING', 'APPROVED', 'IN_PROGRESS', 'FULFILLED', 'CANCELLED');
CREATE TYPE dispatch_status_type AS ENUM ('PENDING', 'DISPATCHED', 'DELIVERED', 'RETURNED');
CREATE TYPE action_type_enum AS ENUM ('ADD', 'UPDATE', 'CONSUME', 'EXPIRE', 'DISPATCH');
CREATE TYPE notification_type_enum AS ENUM ('INFO', 'WARNING', 'ALERT');

-- 2. Create Tables with Constraints

-- Table: users (Central Identity and Role Management)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    role role_type NOT NULL DEFAULT 'VOLUNTEER',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_email_format CHECK (email LIKE '%_@__%.__%')
);

-- Table: locations (Disaster Zone Tracking & Population Impacts)
CREATE TABLE locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    region_name VARCHAR(255) UNIQUE NOT NULL,
    gps_coordinates VARCHAR(100) NOT NULL,
    population_affected INTEGER NOT NULL DEFAULT 0 CHECK (population_affected >= 0),
    risk_level risk_level_type NOT NULL DEFAULT 'LOW',
    status disaster_status_type NOT NULL DEFAULT 'SAFE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table: resources (Real-time Inventory Tracking)
CREATE TABLE resources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type resource_type_enum NOT NULL,
    quantity NUMERIC(12, 2) NOT NULL CHECK (quantity >= 0),
    unit VARCHAR(50) NOT NULL,
    location_id UUID NOT NULL,
    status resource_status_type NOT NULL DEFAULT 'AVAILABLE',
    expiry_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE CASCADE,
    CONSTRAINT chk_expiry_date CHECK (expiry_date IS NULL OR expiry_date > created_at)
);

-- Table: personnel (Rescue Specialists, Field Officers and Volunteers)
CREATE TABLE personnel (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    skills TEXT NOT NULL,
    availability BOOLEAN NOT NULL DEFAULT TRUE,
    assigned_region_id UUID NOT NULL,
    contact_details VARCHAR(255) NOT NULL,
    user_id UUID UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (assigned_region_id) REFERENCES locations(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Table: requests (Emergency Crisis and Incident Reporting)
CREATE TABLE requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    disaster_type VARCHAR(100) NOT NULL,
    affected_area_id UUID NOT NULL,
    priority_level priority_level_type NOT NULL DEFAULT 'MEDIUM',
    required_resources JSONB NOT NULL,
    status request_status_type NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (affected_area_id) REFERENCES locations(id) ON DELETE CASCADE
);

-- Table: allocations (Optimized Aid Allocation & Dispatch Flow)
CREATE TABLE allocations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID NOT NULL,
    resource_id UUID NOT NULL,
    assigned_personnel_id UUID,
    quantity_allocated NUMERIC(12, 2) NOT NULL CHECK (quantity_allocated > 0),
    dispatch_status dispatch_status_type NOT NULL DEFAULT 'PENDING',
    allocated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (request_id) REFERENCES requests(id) ON DELETE CASCADE,
    FOREIGN KEY (resource_id) REFERENCES resources(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_personnel_id) REFERENCES personnel(id) ON DELETE SET NULL
);

-- Table: inventory_logs (Audit Trails for Full Transparency)
CREATE TABLE inventory_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resource_id UUID NOT NULL,
    action_type action_type_enum NOT NULL,
    quantity_changed NUMERIC(12, 2) NOT NULL,
    performed_by_id UUID NOT NULL,
    logged_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (resource_id) REFERENCES resources(id) ON DELETE CASCADE,
    FOREIGN KEY (performed_by_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Table: notifications (Real-time Broadcasts & Escalation Alerts)
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID, -- NULL indicates global system broadcast
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type notification_type_enum NOT NULL DEFAULT 'INFO',
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- =========================================================================
-- 3. SQL INDEXES FOR OPTIMIZED QUERY PERFORMANCE
-- =========================================================================
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_resources_type_status ON resources(type, status);
CREATE INDEX idx_locations_risk ON locations(risk_level, status);
CREATE INDEX idx_requests_status_priority ON requests(status, priority_level);
CREATE INDEX idx_allocations_request ON allocations(request_id);
CREATE INDEX idx_allocations_resource ON allocations(resource_id);

-- =========================================================================
-- 4. DATABASE VIEWS
-- =========================================================================

-- View 1: Real-time Resource Summary per Region
CREATE OR REPLACE VIEW view_resource_status_by_location AS
SELECT 
    l.id AS location_id,
    l.region_name,
    l.status AS disaster_status,
    l.risk_level,
    r.type AS resource_type,
    SUM(r.quantity) AS total_quantity,
    r.unit,
    COUNT(r.id) AS resource_records_count
FROM locations l
LEFT JOIN resources r ON l.id = r.location_id
GROUP BY l.id, l.region_name, l.status, l.risk_level, r.type, r.unit;

-- View 2: Active Crisis Requests with Assigned Allocations
CREATE OR REPLACE VIEW view_active_requests_and_allocations AS
SELECT 
    req.id AS request_id,
    req.disaster_type,
    loc.region_name AS affected_region,
    req.priority_level,
    req.status AS request_status,
    req.required_resources,
    req.created_at AS request_time,
    alloc.id AS allocation_id,
    res.type AS allocated_resource_type,
    alloc.quantity_allocated,
    res.unit AS resource_unit,
    p.name AS assigned_officer,
    alloc.dispatch_status
FROM requests req
JOIN locations loc ON req.affected_area_id = loc.id
LEFT JOIN allocations alloc ON req.id = alloc.request_id
LEFT JOIN resources res ON alloc.resource_id = res.id
LEFT JOIN personnel p ON alloc.assigned_personnel_id = p.id
WHERE req.status IN ('PENDING', 'APPROVED', 'IN_PROGRESS');

-- View 3: Personnel Assignment and Location Details
CREATE OR REPLACE VIEW view_personnel_workload AS
SELECT 
    p.id AS personnel_id,
    p.name AS personnel_name,
    p.skills,
    p.availability,
    l.region_name AS assigned_region,
    l.risk_level AS region_risk_level,
    p.contact_details,
    u.email AS user_email,
    COUNT(a.id) FILTER (WHERE a.dispatch_status IN ('PENDING', 'DISPATCHED')) AS active_dispatches_count
FROM personnel p
JOIN locations l ON p.assigned_region_id = l.id
LEFT JOIN users u ON p.user_id = u.id
LEFT JOIN allocations a ON p.id = a.assigned_personnel_id
GROUP BY p.id, p.name, p.skills, p.availability, l.region_name, l.risk_level, p.contact_details, u.email;

-- =========================================================================
-- 5. DATABASE TRIGGERS & FUNCTIONS
-- =========================================================================

-- Trigger 1: Automatically Log Resource Changes to inventory_logs on update or insert
CREATE OR REPLACE FUNCTION log_resource_changes()
RETURNS TRIGGER AS $$
BEGIN
    -- Only log if quantity changes
    IF (TG_OP = 'UPDATE' AND OLD.quantity <> NEW.quantity) THEN
        INSERT INTO inventory_logs (resource_id, action_type, quantity_changed, performed_by_id)
        VALUES (
            NEW.id,
            CASE 
                WHEN NEW.quantity > OLD.quantity THEN 'ADD'::action_type_enum
                ELSE 'CONSUME'::action_type_enum
            END,
            NEW.quantity - OLD.quantity,
            -- Fallback system administrator ID when API updates resource
            COALESCE((SELECT id FROM users WHERE role = 'ADMIN' ORDER BY created_at LIMIT 1), NEW.id) 
        );
    ELSIF (TG_OP = 'INSERT') THEN
        INSERT INTO inventory_logs (resource_id, action_type, quantity_changed, performed_by_id)
        VALUES (
            NEW.id,
            'ADD'::action_type_enum,
            NEW.quantity,
            COALESCE((SELECT id FROM users WHERE role = 'ADMIN' ORDER BY created_at LIMIT 1), NEW.id)
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_log_resources
AFTER INSERT OR UPDATE ON resources
FOR EACH ROW EXECUTE FUNCTION log_resource_changes();

-- Trigger 2: Low Stock Threshold Alert Trigger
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
        INSERT INTO notifications (id, user_id, title, message, type, is_read, created_at)
        VALUES (
            gen_random_uuid(),
            NULL, -- System-wide broadcast
            'Low Stock Alert: ' || NEW.type::TEXT,
            'Resource ' || NEW.type::TEXT || ' at ' || (SELECT region_name FROM locations WHERE id = NEW.location_id) || ' is low in stock (' || NEW.quantity || ' ' || NEW.unit || ' remaining). Please restock.',
            'WARNING',
            FALSE,
            CURRENT_TIMESTAMP
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_low_stock_alert
BEFORE INSERT OR UPDATE OF quantity ON resources
FOR EACH ROW EXECUTE FUNCTION check_low_stock_threshold();

-- Trigger 3: Personnel Assignment Availability Toggler
CREATE OR REPLACE FUNCTION toggle_personnel_availability()
RETURNS TRIGGER AS $$
BEGIN
    IF (NEW.dispatch_status IN ('PENDING', 'DISPATCHED') AND NEW.assigned_personnel_id IS NOT NULL) THEN
        -- Set personnel availability to FALSE as they are deployed
        UPDATE personnel SET availability = FALSE WHERE id = NEW.assigned_personnel_id;
    ELSIF (NEW.dispatch_status IN ('DELIVERED', 'RETURNED') AND NEW.assigned_personnel_id IS NOT NULL) THEN
        -- Release personnel back to pool
        UPDATE personnel SET availability = TRUE WHERE id = NEW.assigned_personnel_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_toggle_personnel
AFTER INSERT OR UPDATE OF dispatch_status ON allocations
FOR EACH ROW EXECUTE FUNCTION toggle_personnel_availability();

-- =========================================================================
-- 6. STORED PROCEDURES (Operational Functions)
-- =========================================================================

-- Procedure 1: Dispatch Allocation
CREATE OR REPLACE PROCEDURE sp_dispatch_resource(
    p_allocation_id UUID,
    p_user_id UUID
) AS $$
DECLARE
    v_resource_id UUID;
    v_qty NUMERIC(12, 2);
    v_req_id UUID;
BEGIN
    -- Verify allocation exists
    SELECT resource_id, quantity_allocated, request_id INTO v_resource_id, v_qty, v_req_id
    FROM allocations WHERE id = p_allocation_id;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Allocation ID % not found.', p_allocation_id;
    END IF;
    
    -- Update Dispatch Status to 'DISPATCHED'
    UPDATE allocations 
    SET dispatch_status = 'DISPATCHED', updated_at = NOW() 
    WHERE id = p_allocation_id;
    
    -- Subtract quantity from primary resource stock
    UPDATE resources 
    SET quantity = quantity - v_qty, updated_at = NOW() 
    WHERE id = v_resource_id;

    -- Update Request Status to 'IN_PROGRESS'
    UPDATE requests 
    SET status = 'IN_PROGRESS', updated_at = NOW() 
    WHERE id = v_req_id;

    -- Add transaction record to inventory_logs
    INSERT INTO inventory_logs (resource_id, action_type, quantity_changed, performed_by_id)
    VALUES (v_resource_id, 'DISPATCH', -v_qty, p_user_id);
    
    -- Notify coordinator
    INSERT INTO notifications (user_id, title, message, type)
    VALUES (
        p_user_id,
        'Resource Dispatched Successfully',
        'Quantity of ' || v_qty || ' dispatched for Request ID: ' || v_req_id,
        'INFO'
    );
END;
$$ LANGUAGE plpgsql;

-- Procedure 2: Complete Delivery
CREATE OR REPLACE PROCEDURE sp_complete_delivery(
    p_allocation_id UUID
) AS $$
DECLARE
    v_req_id UUID;
    v_unfulfilled_allocations INTEGER;
BEGIN
    -- Update dispatch status to DELIVERED
    UPDATE allocations 
    SET dispatch_status = 'DELIVERED', updated_at = NOW() 
    WHERE id = p_allocation_id;

    -- Fetch related request
    SELECT request_id INTO v_req_id FROM allocations WHERE id = p_allocation_id;

    -- Check if all allocations for this request are DELIVERED
    SELECT COUNT(*) INTO v_unfulfilled_allocations
    FROM allocations 
    WHERE request_id = v_req_id AND dispatch_status <> 'DELIVERED';

    -- If all elements delivered, mark Request as FULFILLED
    IF v_unfulfilled_allocations = 0 THEN
        UPDATE requests 
        SET status = 'FULFILLED', updated_at = NOW() 
        WHERE id = v_req_id;

        INSERT INTO notifications (user_id, title, message, type)
        VALUES (
            NULL,
            'Crisis Request Fulfilled',
            'Emergency Request ' || v_req_id || ' has been fully delivered and fulfilled.',
            'INFO'
        );
    END IF;
END;
$$ LANGUAGE plpgsql;
