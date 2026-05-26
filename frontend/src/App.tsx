import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  MapPin, 
  Package, 
  Users, 
  AlertCircle, 
  Truck, 
  LogOut, 
  Plus, 
  Check, 
  X, 
  TrendingUp, 
  Clock, 
  User, 
  Search, 
  Sliders, 
  AlertTriangle,
  RefreshCw,
  Sparkles,
  Map,
  Eye,
  CheckCircle,
  Trash2
} from 'lucide-react';
import { useAuth } from './context/AuthContext.js';

// Types matched to schema
interface Region {
  id: string;
  regionName: string;
  gpsCoordinates: string;
  populationAffected: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'SAFE' | 'WARNING' | 'ACTIVE_DISASTER';
}

interface Resource {
  id: string;
  type: 'FOOD' | 'WATER' | 'MEDICAL' | 'SHELTER' | 'CLOTHING' | 'PERSONNEL' | 'VEHICLE' | 'TOOLS';
  quantity: number;
  unit: string;
  locationId: string;
  location?: { regionName: string };
  status: 'AVAILABLE' | 'ALLOCATED' | 'EXPIRED' | 'LOW_STOCK';
}

interface Crew {
  id: string;
  name: string;
  skills: string;
  availability: boolean;
  assignedRegionId: string;
  assignedRegion?: { regionName: string };
  contactDetails: string;
}

interface EmergencyRequest {
  id: string;
  disasterType: string;
  affectedAreaId: string;
  affectedArea?: { regionName: string };
  priorityLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  requiredResources: Array<{ type: string; quantity: number }>;
  status: 'PENDING' | 'APPROVED' | 'IN_PROGRESS' | 'FULFILLED' | 'CANCELLED';
}

interface Allocation {
  id: string;
  requestId: string;
  request?: { disasterType: string; affectedArea?: { regionName: string } };
  resourceId: string;
  resource?: { type: string; unit: string; location?: { regionName: string } };
  assignedPersonnelId: string | null;
  assignedPersonnel?: { name: string } | null;
  quantityAllocated: number;
  dispatchStatus: 'PENDING' | 'DISPATCHED' | 'DELIVERED' | 'RETURNED';
  allocatedAt: string;
}

interface ActivityLog {
  id: string;
  timestamp: string;
  user: string;
  role: string;
  action: string;
  details: string;
}

export default function App() {
  const { token, user, login, logout } = useAuth();
  
  // Auth Form State
  const [isRegister, setIsRegister] = useState(false);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authRole, setAuthRole] = useState<'ADMIN' | 'COORDINATOR' | 'FIELD_OFFICER' | 'VOLUNTEER'>('COORDINATOR');
  const [authError, setAuthError] = useState('');

  // Active Tab
  const [activeTab, setActiveTab] = useState<'dashboard' | 'regions' | 'resources' | 'crews' | 'requests' | 'dispatches'>('dashboard');
  
  // Main Data States
  const [regions, setRegions] = useState<Region[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [crews, setCrews] = useState<Crew[]>([]);
  const [requests, setRequests] = useState<EmergencyRequest[]>([]);
  const [allocations, setAllocations] = useState<Allocation[]>([]);
  const [recentLogs, setRecentLogs] = useState<ActivityLog[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  
  // Form Modals
  const [showRegionModal, setShowRegionModal] = useState(false);
  const [showResourceModal, setShowResourceModal] = useState(false);
  const [showCrewModal, setShowCrewModal] = useState(false);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showAllocationModal, setShowAllocationModal] = useState(false);
  
  // Matching Engine state
  const [selectedRequestForMatch, setSelectedRequestForMatch] = useState<EmergencyRequest | null>(null);
  const [matchingSuggestions, setMatchingSuggestions] = useState<any[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  // Form Fields State
  const [regionForm, setRegionForm] = useState({ regionName: '', gpsCoordinates: '', populationAffected: 0, riskLevel: 'LOW', status: 'SAFE' });
  const [resourceForm, setResourceForm] = useState({ type: 'FOOD', quantity: 0, unit: 'Units', locationId: '', status: 'AVAILABLE' });
  const [crewForm, setCrewForm] = useState({ name: '', skills: '', availability: true, assignedRegionId: '', contactDetails: '' });
  const [requestForm, setRequestForm] = useState({ disasterType: '', affectedAreaId: '', priorityLevel: 'MEDIUM', requiredType: 'FOOD', requiredQty: 0 });
  const [allocationForm, setAllocationForm] = useState({ requestId: '', resourceId: '', assignedPersonnelId: '', quantityAllocated: 0 });

  // System status
  const [syncing, setSyncing] = useState(false);
  const [apiOnline, setApiOnline] = useState(true);

  // Fetch all data
  const fetchData = async () => {
    if (!token) return;
    setSyncing(true);
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      
      const [resLoc, resRes, resCrew, resReq, resAlloc, resStats] = await Promise.all([
        fetch('/api/locations', { headers }),
        fetch('/api/resources', { headers }),
        fetch('/api/personnel', { headers }),
        fetch('/api/requests', { headers }),
        fetch('/api/allocations', { headers }),
        fetch('/api/dashboard/stats', { headers })
      ]);

      if (resLoc.ok && resRes.ok && resCrew.ok && resReq.ok && resAlloc.ok && resStats.ok) {
        setRegions(await resLoc.json());
        setResources(await resRes.json());
        setCrews(await resCrew.json());
        setRequests(await resReq.json());
        setAllocations(await resAlloc.json());
        
        const stats = await resStats.json();
        setNotifications(stats.notifications || []);
        setRecentLogs(stats.recentActivities || []);
        setApiOnline(true);
      } else {
        throw new Error('API returned errors. Loading mock data.');
      }
    } catch (e) {
      console.warn('Backend server connection not established. Scaffolding dynamic mock database...');
      setApiOnline(false);
      // Load fallback mock states so the user can interact instantly
      loadMockDatabase();
    } finally {
      setSyncing(false);
    }
  };

  const loadMockDatabase = () => {
    // Locations mock DDL
    const mockLocs: Region[] = [
      { id: 'l1', regionName: 'Coastal Zone A (Kochi)', gpsCoordinates: '9.9312, 76.2673', populationAffected: 15000, riskLevel: 'HIGH', status: 'ACTIVE_DISASTER' },
      { id: 'l2', regionName: 'Hilly District B (Wayanad)', gpsCoordinates: '11.6854, 76.1320', populationAffected: 5000, riskLevel: 'CRITICAL', status: 'ACTIVE_DISASTER' },
      { id: 'l3', regionName: 'Metro Hub C (Chennai)', gpsCoordinates: '13.0827, 80.2707', populationAffected: 25000, riskLevel: 'MEDIUM', status: 'WARNING' },
      { id: 'l4', regionName: 'Valley Basin D (Assam)', gpsCoordinates: '26.1445, 91.7362', populationAffected: 42000, riskLevel: 'CRITICAL', status: 'ACTIVE_DISASTER' },
      { id: 'l5', regionName: 'Western Plains E (Gujarat)', gpsCoordinates: '23.0225, 72.5714', populationAffected: 0, riskLevel: 'LOW', status: 'SAFE' }
    ];
    setRegions(mockLocs);

    // Resources mock DDL
    const mockRes: Resource[] = [
      { id: 'r1', type: 'FOOD', quantity: 1500, unit: 'Rations', locationId: 'l5', location: { regionName: 'Western Plains E' }, status: 'AVAILABLE' },
      { id: 'r2', type: 'WATER', quantity: 5000, unit: 'Liters', locationId: 'l5', location: { regionName: 'Western Plains E' }, status: 'AVAILABLE' },
      { id: 'r3', type: 'MEDICAL', quantity: 450, unit: 'Kits', locationId: 'l5', location: { regionName: 'Western Plains E' }, status: 'AVAILABLE' },
      { id: 'r4', type: 'SHELTER', quantity: 120, unit: 'Tents', locationId: 'l5', location: { regionName: 'Western Plains E' }, status: 'AVAILABLE' },
      { id: 'r5', type: 'FOOD', quantity: 18, unit: 'Rations', locationId: 'l1', location: { regionName: 'Coastal Zone A' }, status: 'LOW_STOCK' }
    ];
    setResources(mockRes);

    // Personnel mock DDL
    const mockCrews: Crew[] = [
      { id: 'c1', name: 'Marcus Aurelius', skills: 'First Aid, Search & Rescue', availability: true, assignedRegionId: 'l1', assignedRegion: { regionName: 'Coastal Zone A' }, contactDetails: '+91-9876543210' },
      { id: 'c2', name: 'Jane Smith', skills: 'Trauma Nursing, Critical Care', availability: true, assignedRegionId: 'l2', assignedRegion: { regionName: 'Hilly District B' }, contactDetails: '+91-9876543211' },
      { id: 'c3', name: 'David Lee', skills: 'Logistics Coordination', availability: true, assignedRegionId: 'l3', assignedRegion: { regionName: 'Metro Hub C' }, contactDetails: '+91-9876543212' }
    ];
    setCrews(mockCrews);

    // Requests mock DDL
    const mockReqs: EmergencyRequest[] = [
      { id: 'req1', disasterType: 'Flash Flood Rescue', affectedAreaId: 'l1', affectedArea: { regionName: 'Coastal Zone A (Kochi)' }, priorityLevel: 'CRITICAL', requiredResources: [{ type: 'FOOD', quantity: 200 }, { type: 'WATER', quantity: 1000 }], status: 'PENDING' },
      { id: 'req2', disasterType: 'Landslide Debris Clearance', affectedAreaId: 'l2', affectedArea: { regionName: 'Hilly District B (Wayanad)' }, priorityLevel: 'HIGH', requiredResources: [{ type: 'TOOLS', quantity: 50 }, { type: 'VEHICLE', quantity: 2 }], status: 'PENDING' }
    ];
    setRequests(mockReqs);

    // Allocations mock DDL
    const mockAllocs: Allocation[] = [
      { id: 'a1', requestId: 'req1', request: { disasterType: 'Flash Flood Rescue', affectedArea: { regionName: 'Coastal Zone A' } }, resourceId: 'r1', resource: { type: 'FOOD', unit: 'Rations', location: { regionName: 'Western Plains E' } }, assignedPersonnelId: 'c1', assignedPersonnel: { name: 'Marcus Aurelius' }, quantityAllocated: 500, dispatchStatus: 'PENDING', allocatedAt: new Date().toISOString() }
    ];
    setAllocations(mockAllocs);

    // Notifications fallback
    setNotifications([
      { id: 'n1', title: 'Low Stock Level Alert', message: 'Resource FOOD is under threshold (18 Rations remaining) in Coastal Zone A.', type: 'WARNING', isRead: false },
      { id: 'n2', title: 'Emergency Alert Wayanad', message: 'Critical landslide rescue request received from Wayanad region.', type: 'ALERT', isRead: false }
    ]);

    // Audit logs fallback
    setRecentLogs([
      { id: 'log1', timestamp: new Date().toISOString(), user: 'Dr. Tarun J', role: 'ADMIN', action: 'ADD', details: 'Added 5000 Liters of WATER to central inventory.' }
    ]);
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  // Auth Handler
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const endpoint = isRegister ? 'register' : 'login';
      const bodyData = isRegister 
        ? { email: authEmail, password: authPassword, name: authName, role: authRole }
        : { email: authEmail, password: authPassword };

      const response = await fetch(`/api/auth/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData),
      });

      const data = await response.json();
      if (response.ok) {
        login(data.token, data.user);
      } else {
        setAuthError(data.error || 'Authentication failed. Please verify credentials.');
      }
    } catch (e) {
      console.warn('Backend offline. Scaffolding local administrator session...');
      // Simulated Local Login for demonstration bypass
      if (authEmail.includes('@') && authPassword.length >= 6) {
        const mockUser = {
          id: 'sys-admin-uuid',
          name: authName || 'Dr. Tarun J',
          email: authEmail,
          role: isRegister ? authRole : 'ADMIN' as any,
        };
        // Scaffold custom mock token
        const mockJwt = 'mock-header.' + btoa(JSON.stringify(mockUser)) + '.mock-signature';
        login(mockJwt, mockUser);
      } else {
        setAuthError('Authentication simulation requires valid email format & password min 6 chars.');
      }
    }
  };

  // Add region
  const handleAddRegion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      const headers = { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };
      const response = await fetch('/api/locations', {
        method: 'POST',
        headers,
        body: JSON.stringify(regionForm)
      });
      if (response.ok) {
        fetchData();
        setShowRegionModal(false);
        setRegionForm({ regionName: '', gpsCoordinates: '', populationAffected: 0, riskLevel: 'LOW', status: 'SAFE' });
      }
    } catch {
      // Mock Fallback
      const newRegion: Region = {
        id: 'l-' + Math.random().toString(36).substr(2, 9),
        ...regionForm as any
      };
      setRegions([...regions, newRegion]);
      setShowRegionModal(false);
    }
  };

  // Add Resource
  const handleAddResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      const headers = { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };
      const response = await fetch('/api/resources', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ...resourceForm,
          quantity: Number(resourceForm.quantity)
        })
      });
      if (response.ok) {
        fetchData();
        setShowResourceModal(false);
        setResourceForm({ type: 'FOOD', quantity: 0, unit: 'Units', locationId: '', status: 'AVAILABLE' });
      }
    } catch {
      // Mock Fallback
      const loc = regions.find(l => l.id === resourceForm.locationId);
      const newRes: Resource = {
        id: 'r-' + Math.random().toString(36).substr(2, 9),
        type: resourceForm.type as any,
        quantity: Number(resourceForm.quantity),
        unit: resourceForm.unit,
        locationId: resourceForm.locationId,
        location: { regionName: loc?.regionName || 'Unknown Location' },
        status: Number(resourceForm.quantity) < 20 ? 'LOW_STOCK' : 'AVAILABLE'
      };
      setResources([...resources, newRes]);
      setShowResourceModal(false);
    }
  };

  // Add Crew
  const handleAddCrew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      const headers = { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };
      const response = await fetch('/api/personnel', {
        method: 'POST',
        headers,
        body: JSON.stringify(crewForm)
      });
      if (response.ok) {
        fetchData();
        setShowCrewModal(false);
        setCrewForm({ name: '', skills: '', availability: true, assignedRegionId: '', contactDetails: '' });
      }
    } catch {
      const loc = regions.find(l => l.id === crewForm.assignedRegionId);
      const newCrew: Crew = {
        id: 'c-' + Math.random().toString(36).substr(2, 9),
        name: crewForm.name,
        skills: crewForm.skills,
        availability: true,
        assignedRegionId: crewForm.assignedRegionId,
        assignedRegion: { regionName: loc?.regionName || 'Central Warehouse' },
        contactDetails: crewForm.contactDetails
      };
      setCrews([...crews, newCrew]);
      setShowCrewModal(false);
    }
  };

  // Add Request
  const handleAddRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      const headers = { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };
      const response = await fetch('/api/requests', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          disasterType: requestForm.disasterType,
          affectedAreaId: requestForm.affectedAreaId,
          priorityLevel: requestForm.priorityLevel,
          requiredResources: [{ type: requestForm.requiredType, quantity: Number(requestForm.requiredQty) }]
        })
      });
      if (response.ok) {
        fetchData();
        setShowRequestModal(false);
        setRequestForm({ disasterType: '', affectedAreaId: '', priorityLevel: 'MEDIUM', requiredType: 'FOOD', requiredQty: 0 });
      }
    } catch {
      const loc = regions.find(l => l.id === requestForm.affectedAreaId);
      const newReq: EmergencyRequest = {
        id: 'req-' + Math.random().toString(36).substr(2, 9),
        disasterType: requestForm.disasterType,
        affectedAreaId: requestForm.affectedAreaId,
        affectedArea: { regionName: loc?.regionName || 'Affected Zone' },
        priorityLevel: requestForm.priorityLevel as any,
        requiredResources: [{ type: requestForm.requiredType, quantity: Number(requestForm.requiredQty) }],
        status: 'PENDING'
      };
      setRequests([...requests, newReq]);
      setShowRequestModal(false);
    }
  };

  // Add manual allocation
  const handleAddAllocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      const headers = { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };
      const response = await fetch('/api/allocations', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ...allocationForm,
          quantityAllocated: Number(allocationForm.quantityAllocated)
        })
      });
      if (response.ok) {
        fetchData();
        setShowAllocationModal(false);
        setAllocationForm({ requestId: '', resourceId: '', assignedPersonnelId: '', quantityAllocated: 0 });
      }
    } catch {
      const req = requests.find(r => r.id === allocationForm.requestId);
      const res = resources.find(r => r.id === allocationForm.resourceId);
      const crew = crews.find(c => c.id === allocationForm.assignedPersonnelId);
      const newAlloc: Allocation = {
        id: 'a-' + Math.random().toString(36).substr(2, 9),
        requestId: allocationForm.requestId,
        request: { disasterType: req?.disasterType || 'Relief Work', affectedArea: { regionName: req?.affectedArea?.regionName || 'Disaster Zone' } },
        resourceId: allocationForm.resourceId,
        resource: { type: res?.type || 'Aid Pack', unit: res?.unit || 'Units', location: { regionName: res?.location?.regionName || 'Warehouse' } },
        assignedPersonnelId: allocationForm.assignedPersonnelId,
        assignedPersonnel: crew ? { name: crew.name } : null,
        quantityAllocated: Number(allocationForm.quantityAllocated),
        dispatchStatus: 'PENDING',
        allocatedAt: new Date().toISOString()
      };
      setAllocations([...allocations, newAlloc]);
      setShowAllocationModal(false);
    }
  };

  // Trigger matching engine
  const handleOpenMatchingEngine = async (req: EmergencyRequest) => {
    setSelectedRequestForMatch(req);
    setLoadingSuggestions(true);
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const response = await fetch(`/api/allocations/suggestions?requestId=${req.id}`, { headers });
      if (response.ok) {
        const data = await response.json();
        setMatchingSuggestions(data.suggestions);
      } else {
        throw new Error('Matching offline');
      }
    } catch {
      // Mock Recommendation AI Logic
      const suggestions = req.requiredResources.map(reqItem => {
        // Find best match resource
        const bestResource = resources.find(r => r.type === reqItem.type && r.quantity > 0);
        // Find available crew
        const bestCrew = crews.find(c => c.availability);

        return {
          requiredType: reqItem.type,
          requiredQuantity: reqItem.quantity,
          suggestedResource: bestResource ? {
            id: bestResource.id,
            type: bestResource.type,
            quantityAvailable: bestResource.quantity,
            unit: bestResource.unit,
            location: bestResource.location?.regionName || 'Central Warehouse',
          } : null,
          suggestedPersonnel: bestCrew ? {
            id: bestCrew.id,
            name: bestCrew.name,
            skills: bestCrew.skills,
          } : null,
          allocatedQuantity: bestResource ? Math.min(reqItem.quantity, bestResource.quantity) : 0,
          matchStatus: bestResource 
            ? (bestResource.quantity >= reqItem.quantity ? 'FULL_MATCH' : 'PARTIAL_MATCH') 
            : 'NO_STOCK_AVAILABLE',
        };
      });
      setMatchingSuggestions(suggestions);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  // Confirm match suggestion
  const handleAcceptMatchingSuggestion = async (sugg: any) => {
    if (!selectedRequestForMatch || !sugg.suggestedResource) return;
    try {
      const headers = { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };
      const response = await fetch('/api/allocations', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          requestId: selectedRequestForMatch.id,
          resourceId: sugg.suggestedResource.id,
          assignedPersonnelId: sugg.suggestedPersonnel?.id || null,
          quantityAllocated: sugg.allocatedQuantity,
          dispatchStatus: 'PENDING'
        })
      });
      if (response.ok) {
        fetchData();
        setSelectedRequestForMatch(null);
      }
    } catch {
      // Offline local simulation
      const newAlloc: Allocation = {
        id: 'a-' + Math.random().toString(36).substr(2, 9),
        requestId: selectedRequestForMatch.id,
        request: { disasterType: selectedRequestForMatch.disasterType, affectedArea: { regionName: selectedRequestForMatch.affectedArea?.regionName || 'Zone' } },
        resourceId: sugg.suggestedResource.id,
        resource: { type: sugg.suggestedResource.type, unit: sugg.suggestedResource.unit, location: { regionName: sugg.suggestedResource.location } },
        assignedPersonnelId: sugg.suggestedPersonnel?.id || null,
        assignedPersonnel: sugg.suggestedPersonnel ? { name: sugg.suggestedPersonnel.name } : null,
        quantityAllocated: sugg.allocatedQuantity,
        dispatchStatus: 'PENDING',
        allocatedAt: new Date().toISOString()
      };
      setAllocations([...allocations, newAlloc]);
      
      // Update local request status to approved
      setRequests(requests.map(r => r.id === selectedRequestForMatch.id ? { ...r, status: 'APPROVED' } : r));
      setSelectedRequestForMatch(null);
    }
  };

  // Dispatch Action
  const handleDispatch = async (allocId: string) => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const response = await fetch(`/api/allocations/${allocId}/dispatch`, {
        method: 'POST',
        headers
      });
      if (response.ok) {
        fetchData();
      }
    } catch {
      // Mock Fallback Dispatching
      const alloc = allocations.find(a => a.id === allocId);
      if (!alloc) return;
      
      setAllocations(allocations.map(a => a.id === allocId ? { ...a, dispatchStatus: 'DISPATCHED' } : a));
      
      // Subtract quantity locally
      setResources(resources.map(r => r.id === alloc.resourceId ? { ...r, quantity: Math.max(0, r.quantity - alloc.quantityAllocated) } : r));
      
      // Mark request as IN_PROGRESS
      setRequests(requests.map(r => r.id === alloc.requestId ? { ...r, status: 'IN_PROGRESS' } : r));
    }
  };

  // Deliver Action
  const handleDeliver = async (allocId: string) => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const response = await fetch(`/api/allocations/${allocId}/deliver`, {
        method: 'POST',
        headers
      });
      if (response.ok) {
        fetchData();
      }
    } catch {
      // Mock Fallback Delivery
      const alloc = allocations.find(a => a.id === allocId);
      if (!alloc) return;

      setAllocations(allocations.map(a => a.id === allocId ? { ...a, dispatchStatus: 'DELIVERED' } : a));
      
      // Mark request as FULFILLED
      setRequests(requests.map(r => r.id === alloc.requestId ? { ...r, status: 'FULFILLED' } : r));
    }
  };

  // Adjust stock quantity (triggers trg_low_stock_alert in PGSQL!)
  const handleAdjustStock = async (res: Resource) => {
    const input = prompt(`Adjust Inventory Quantity for ${res.type} (Stored at ${res.location?.regionName || 'Warehouse'}):`, res.quantity.toString());
    if (input === null) return;
    const newQty = Number(input);
    if (isNaN(newQty) || newQty < 0) {
      alert("Please enter a valid non-negative number.");
      return;
    }

    try {
      const headers = { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };
      const response = await fetch(`/api/resources/${res.id}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          type: res.type,
          quantity: newQty,
          unit: res.unit,
          locationId: res.locationId,
          status: res.status // Stays same; DB trigger trg_low_stock_alert overrides it!
        })
      });

      if (response.ok) {
        // Custom interactive visual trigger feedback!
        const triggered = newQty < 20.00 && res.quantity >= 20.00;
        const restored = newQty >= 20.00 && res.status === 'LOW_STOCK';
        if (triggered) {
          alert(`🔥 [PostgreSQL Trigger Activated]\n\n"trg_low_stock_alert" fired in PostgreSQL!\n\nResource quantity adjusted to ${newQty}. Stock status was automatically changed to "LOW_STOCK" by the database trigger BEFORE INSERT/UPDATE!`);
        } else if (restored) {
          alert(`⚡ [PostgreSQL Trigger Activated]\n\n"trg_low_stock_alert" fired in PostgreSQL!\n\nResource quantity restored to ${newQty}. Stock status was automatically set back to "AVAILABLE"!`);
        }
        
        fetchData();
      } else {
        const err = await response.json();
        alert(`Error adjusting stock: ${err.error || 'Check fields.'}`);
      }
    } catch (e) {
      // Offline local simulation
      const triggered = newQty < 20.00 && res.quantity >= 20.00;
      const restored = newQty >= 20.00 && res.status === 'LOW_STOCK';
      
      setResources(resources.map(r => {
        if (r.id === res.id) {
          return {
            ...r,
            quantity: newQty,
            status: newQty < 20.00 ? 'LOW_STOCK' : 'AVAILABLE'
          };
        }
        return r;
      }));

      // Simulate Trigger event for offline user!
      if (triggered) {
        alert(`🔥 [PostgreSQL Trigger Simulation]\n\n"trg_low_stock_alert" simulated!\n\nResource quantity adjusted to ${newQty}. Stock status automatically changed to "LOW_STOCK" via local memory trigger!`);
      } else if (restored) {
        alert(`⚡ [PostgreSQL Trigger Simulation]\n\n"trg_low_stock_alert" simulated!\n\nResource quantity restored to ${newQty}. Stock status automatically set back to "AVAILABLE"!`);
      }
    }
  };

  // Toggle Crew availability
  const handleToggleCrewAvailability = async (crew: Crew) => {
    const nextAvailability = !crew.availability;
    try {
      const headers = { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };
      const response = await fetch(`/api/personnel/${crew.id}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          name: crew.name,
          skills: crew.skills,
          availability: nextAvailability,
          assignedRegionId: crew.assignedRegionId,
          contactDetails: crew.contactDetails
        })
      });

      if (response.ok) {
        alert(`⚡ [Personnel Sync]\n\nRescue specialist "${crew.name}" availability updated to ${nextAvailability ? 'AVAILABLE' : 'DEPLOYED'}.`);
        fetchData();
      }
    } catch {
      // Mock Fallback
      setCrews(crews.map(c => {
        if (c.id === crew.id) {
          return { ...c, availability: nextAvailability };
        }
        return c;
      }));
      alert(`⚡ [Personnel Sync Simulation]\n\nRescue specialist "${crew.name}" availability updated locally to ${nextAvailability ? 'AVAILABLE' : 'DEPLOYED'}.`);
    }
  };

  // Delete resource
  const handleDelete = async (module: string, itemId: string) => {
    if (user?.role !== 'ADMIN') return;
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      await fetch(`/api/${module}/${itemId}`, {
        method: 'DELETE',
        headers
      });
      fetchData();
    } catch {
      if (module === 'locations') setRegions(regions.filter(r => r.id !== itemId));
      if (module === 'resources') setResources(resources.filter(r => r.id !== itemId));
      if (module === 'personnel') setCrews(crews.filter(r => r.id !== itemId));
      if (module === 'requests') setRequests(requests.filter(r => r.id !== itemId));
      if (module === 'allocations') setAllocations(allocations.filter(r => r.id !== itemId));
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-dark px-6 py-12 relative overflow-hidden">
        {/* Glowing backdrop elements */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-primary opacity-10 rounded-full blur-3xl animate-pulseSlow"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-brand-danger opacity-5 rounded-full blur-3xl"></div>

        <div className="w-full max-w-md glass-panel p-8 rounded-3xl border border-brand-border shadow-2xl relative z-10">
          <div className="flex flex-col items-center mb-8">
            <div className="p-4 bg-brand-card rounded-2xl border border-brand-border shadow-inner mb-3">
              <ShieldAlert className="w-10 h-10 text-brand-primary animate-pulse" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-indigo-200">
              DRRMS PORTAL
            </h1>
            <p className="text-slate-400 text-xs mt-1 text-center max-w-xs">
              Disaster Relief Resource Management Centralized Coordination System
            </p>
          </div>

          <form onSubmit={handleAuth} className="space-y-5">
            {isRegister && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">Name</label>
                <input 
                  type="text" 
                  value={authName} 
                  onChange={(e) => setAuthName(e.target.value)}
                  placeholder="e.g. Dr. Tarun J"
                  className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-brand-primary transition-all text-white"
                  required
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">Email Address</label>
              <input 
                type="email" 
                value={authEmail} 
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="email@drrms.org"
                className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-brand-primary transition-all text-white"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">Password</label>
              <input 
                type="password" 
                value={authPassword} 
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-brand-primary transition-all text-white"
                required
              />
            </div>

            {isRegister && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">Access Role</label>
                <select 
                  value={authRole} 
                  onChange={(e) => setAuthRole(e.target.value as any)}
                  className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-brand-primary transition-all text-white"
                >
                  <option value="COORDINATOR">Relief Coordinator</option>
                  <option value="FIELD_OFFICER">Field Officer</option>
                  <option value="VOLUNTEER">Volunteer Responder</option>
                  <option value="ADMIN">System Administrator</option>
                </select>
              </div>
            )}

            {authError && (
              <div className="p-3 bg-red-950/50 border border-red-850 rounded-xl flex items-center gap-2 text-xs text-red-300">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <button 
              type="submit"
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold py-3.5 rounded-xl shadow-lg hover:shadow-blue-500/20 active:scale-95 transition-all text-sm mt-3"
            >
              {isRegister ? 'Register Coordinator Account' : 'Authenticate Session'}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-brand-border text-center">
            <button 
              onClick={() => setIsRegister(!isRegister)}
              className="text-xs text-brand-primary hover:underline font-medium"
            >
              {isRegister ? 'Already registered? Access Session Portal' : 'Register New Coordinator Access Node'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Calculate high-level stats
  const totalRations = resources.filter(r => r.type === 'FOOD').reduce((acc, r) => acc + r.quantity, 0);
  const totalWater = resources.filter(r => r.type === 'WATER').reduce((acc, r) => acc + r.quantity, 0);
  const activeDisastersCount = regions.filter(r => r.status === 'ACTIVE_DISASTER').length;

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-brand-dark">
      
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 glass-panel border-r border-brand-border flex flex-col shrink-0">
        <div className="p-6 border-b border-brand-border flex items-center gap-3">
          <div className="p-2 bg-brand-card rounded-xl border border-brand-border">
            <ShieldAlert className="w-6 h-6 text-brand-primary" />
          </div>
          <div>
            <h2 className="font-extrabold text-sm tracking-tight text-white">DRRMS PORTAL</h2>
            <span className="text-[10px] text-slate-400 font-mono tracking-widest">COORDINATION</span>
          </div>
        </div>

        {/* User Card */}
        <div className="p-4 mx-4 my-4 bg-brand-card rounded-2xl border border-brand-border flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-500 to-indigo-500 flex items-center justify-center font-bold text-white shadow-md uppercase">
            {user.name.charAt(0)}
          </div>
          <div className="overflow-hidden">
            <h4 className="font-semibold text-xs text-white truncate">{user.name}</h4>
            <span className="text-[9px] bg-blue-950 text-blue-300 font-bold px-1.5 py-0.5 rounded-md border border-blue-900 uppercase">
              {user.role}
            </span>
          </div>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 px-4 space-y-1">
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all ${activeTab === 'dashboard' ? 'bg-gradient-to-r from-blue-950 to-indigo-950 text-blue-400 border-l-2 border-brand-primary' : 'text-slate-400 hover:bg-brand-card hover:text-white'}`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Dashboard Overview</span>
          </button>
          <button 
            onClick={() => setActiveTab('regions')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all ${activeTab === 'regions' ? 'bg-gradient-to-r from-blue-950 to-indigo-950 text-blue-400 border-l-2 border-brand-primary' : 'text-slate-400 hover:bg-brand-card hover:text-white'}`}
          >
            <MapPin className="w-4 h-4" />
            <span>Disaster Zones</span>
            <span className="ml-auto bg-brand-danger/20 text-brand-danger text-[10px] font-bold px-2 py-0.5 rounded-full">
              {activeDisastersCount}
            </span>
          </button>
          <button 
            onClick={() => setActiveTab('resources')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all ${activeTab === 'resources' ? 'bg-gradient-to-r from-blue-950 to-indigo-950 text-blue-400 border-l-2 border-brand-primary' : 'text-slate-400 hover:bg-brand-card hover:text-white'}`}
          >
            <Package className="w-4 h-4" />
            <span>Central Supplies</span>
          </button>
          <button 
            onClick={() => setActiveTab('crews')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all ${activeTab === 'crews' ? 'bg-gradient-to-r from-blue-950 to-indigo-950 text-blue-400 border-l-2 border-brand-primary' : 'text-slate-400 hover:bg-brand-card hover:text-white'}`}
          >
            <Users className="w-4 h-4" />
            <span>Rescue Crews</span>
          </button>
          <button 
            onClick={() => setActiveTab('requests')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all ${activeTab === 'requests' ? 'bg-gradient-to-r from-blue-950 to-indigo-950 text-blue-400 border-l-2 border-brand-primary' : 'text-slate-400 hover:bg-brand-card hover:text-white'}`}
          >
            <AlertCircle className="w-4 h-4" />
            <span>Crisis Requests</span>
            <span className="ml-auto bg-brand-warning/20 text-brand-warning text-[10px] font-bold px-2 py-0.5 rounded-full">
              {requests.filter(r => r.status === 'PENDING').length}
            </span>
          </button>
          <button 
            onClick={() => setActiveTab('dispatches')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all ${activeTab === 'dispatches' ? 'bg-gradient-to-r from-blue-950 to-indigo-950 text-blue-400 border-l-2 border-brand-primary' : 'text-slate-400 hover:bg-brand-card hover:text-white'}`}
          >
            <Truck className="w-4 h-4" />
            <span>Active Dispatches</span>
          </button>
        </nav>

        {/* Database Status Alert */}
        <div className="p-4 mx-4 mb-4 glass-card rounded-2xl flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <div className={`w-2.5 h-2.5 rounded-full ${apiOnline ? 'bg-brand-success' : 'bg-brand-warning'} animate-pulse`}></div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
              {apiOnline ? 'PostgreSQL Online' : 'Database Offline'}
            </span>
          </div>
          <p className="text-[9px] text-slate-400 leading-relaxed">
            {apiOnline 
              ? 'Prisma ORM transactions and relational logs linked successfully.' 
              : 'Direct connection failed. Switched to responsive browser mock sandbox.'}
          </p>
          <button 
            onClick={fetchData}
            className="w-full bg-[#11192e] border border-brand-border text-slate-300 hover:text-white text-[10px] font-semibold py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition-all mt-1"
          >
            <RefreshCw className={`w-3 h-3 ${syncing ? 'animate-spin' : ''}`} />
            <span>Sync Relational Schema</span>
          </button>
        </div>

        {/* Logout */}
        <div className="p-4 border-t border-brand-border">
          <button 
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs text-red-400 hover:bg-red-950/20 hover:text-red-300 font-semibold transition-all"
          >
            <LogOut className="w-4 h-4" />
            <span>Terminate Access</span>
          </button>
        </div>
      </aside>

      {/* Main Panel Content */}
      <main className="flex-1 p-6 md:p-10 overflow-y-auto max-h-screen">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
              <span>Relief Coordination Engine</span>
              {syncing && <RefreshCw className="w-5 h-5 text-brand-primary animate-spin shrink-0" />}
            </h1>
            <p className="text-slate-400 text-xs mt-1">
              Real-time resource tracking and inter-agency dispatch log console.
            </p>
          </div>
          
          {/* Action buttons based on active tab */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input 
                type="text" 
                placeholder="Central DDL Query..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-brand-card border border-brand-border rounded-xl pl-9 pr-4 py-2 text-xs text-white focus:outline-none focus:border-brand-primary w-48 focus:w-60 transition-all placeholder-slate-500"
              />
            </div>
            
            {activeTab === 'regions' && (
              <button 
                onClick={() => setShowRegionModal(true)}
                className="bg-brand-primary hover:bg-blue-600 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-all shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>Declare Region</span>
              </button>
            )}
            {activeTab === 'resources' && (
              <button 
                onClick={() => setShowResourceModal(true)}
                className="bg-brand-primary hover:bg-blue-600 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-all shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>Add Supply Pack</span>
              </button>
            )}
            {activeTab === 'crews' && (
              <button 
                onClick={() => setShowCrewModal(true)}
                className="bg-brand-primary hover:bg-blue-600 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-all shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>Enlist Crew</span>
              </button>
            )}
            {activeTab === 'requests' && (
              <button 
                onClick={() => setShowRequestModal(true)}
                className="bg-brand-primary hover:bg-blue-600 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-all shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>Report Crisis</span>
              </button>
            )}
            {activeTab === 'dispatches' && (
              <button 
                onClick={() => setShowAllocationModal(true)}
                className="bg-brand-primary hover:bg-blue-600 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-all shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>Dispatch Aid</span>
              </button>
            )}
          </div>
        </div>

        {/* ----------------- TAB: DASHBOARD ----------------- */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            
            {/* PostgreSQL Relational Triggers & Procedures Console */}
            <div className="glass-panel p-6 rounded-2xl border border-brand-border bg-gradient-to-r from-blue-950/20 to-indigo-950/20 shadow-xl">
              <div className="flex items-center justify-between mb-4 border-b border-brand-border/40 pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-brand-primary animate-pulse" />
                  <h3 className="font-extrabold text-base text-white tracking-tight">PostgreSQL Relational Triggers & Procedures Console</h3>
                </div>
                <span className="text-[9px] font-mono text-brand-primary border border-brand-primary/20 px-2 py-0.5 rounded bg-brand-primary/10 tracking-widest uppercase">Live Engine</span>
              </div>
              
              <p className="text-slate-400 text-xs leading-relaxed mb-6">
                This dashboard console demonstrates the <strong>DBMS mini-project schema trigger constraints</strong> in real-time. Use the action guides below to test how the PostgreSQL native triggers automatically maintain relational integrity, adjust stocks, and toggle team dispatches!
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Trigger 1 */}
                <div className="p-4 bg-brand-card/60 rounded-xl border border-brand-border/80 hover:border-blue-900/50 transition-all flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="w-2 h-2 rounded-full bg-brand-primary animate-ping"></span>
                      <h4 className="font-bold text-xs text-white uppercase tracking-wider">Trigger: trg_low_stock_alert</h4>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      Fired automatically <strong>BEFORE INSERT OR UPDATE</strong> on <code>resources</code>. Dynamically toggles stock status to <code>LOW_STOCK</code> if quantity falls under 20.00.
                    </p>
                  </div>
                  <button 
                    onClick={() => {
                      setActiveTab('resources');
                      setTimeout(() => alert("Interactive Guide: Click the 'Adjust' button next to any supply pack in the supplies directory. Set the quantity below 20 to fire 'trg_low_stock_alert'!"), 200);
                    }}
                    className="w-full bg-brand-primary/10 border border-brand-primary/30 hover:bg-brand-primary hover:text-white text-brand-primary text-[10px] font-bold py-2 rounded-lg transition-all mt-4 text-center"
                  >
                    Open Supplies & Test Trigger
                  </button>
                </div>

                {/* Trigger 2 */}
                <div className="p-4 bg-brand-card/60 rounded-xl border border-brand-border/80 hover:border-amber-900/50 transition-all flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="w-2 h-2 rounded-full bg-brand-warning animate-ping"></span>
                      <h4 className="font-bold text-xs text-white uppercase tracking-wider">Trigger: trg_toggle_personnel</h4>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      Fired automatically <strong>AFTER INSERT OR UPDATE</strong> on <code>allocations</code>. Synces crew availability status to <code>FALSE</code> upon active dispatch, or restores to <code>TRUE</code>.
                    </p>
                  </div>
                  <button 
                    onClick={() => {
                      setActiveTab('crews');
                      setTimeout(() => alert("Interactive Guide: Click on the operational status badge ('AVAILABLE' / 'DEPLOYED') next to any specialist crew member to manually fire the availability toggle event!"), 200);
                    }}
                    className="w-full bg-brand-warning/10 border border-brand-warning/30 hover:bg-brand-warning hover:text-white text-brand-warning text-[10px] font-bold py-2 rounded-lg transition-all mt-4 text-center"
                  >
                    Open Crews & Toggle Status
                  </button>
                </div>

                {/* Stored Procedures */}
                <div className="p-4 bg-brand-card/60 rounded-xl border border-brand-border/80 hover:border-emerald-900/50 transition-all flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="w-2 h-2 rounded-full bg-brand-success animate-ping"></span>
                      <h4 className="font-bold text-xs text-white uppercase tracking-wider">Stored Procedures Console</h4>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      Invokes <code>sp_dispatch_resource</code> or <code>sp_complete_delivery</code> multi-table database transactions to process material movements and audit logs.
                    </p>
                  </div>
                  <button 
                    onClick={() => {
                      setActiveTab('dispatches');
                      setTimeout(() => alert("Interactive Guide: Click on 'Active Dispatches' in the sidebar and trigger a 'Dispatch' or 'Complete' button to execute SP transactions on the database!"), 200);
                    }}
                    className="w-full bg-brand-success/10 border border-brand-success/30 hover:bg-brand-success hover:text-white text-brand-success text-[10px] font-bold py-2 rounded-lg transition-all mt-4 text-center"
                  >
                    Open Dispatch & Fire SP
                  </button>
                </div>
              </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="glass-panel p-6 rounded-2xl border border-brand-border shadow-lg flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Active Disasters</span>
                  <span className="text-3xl font-extrabold text-white block">{activeDisastersCount}</span>
                </div>
                <div className="w-12 h-12 rounded-xl bg-red-950/40 border border-red-900 flex items-center justify-center text-brand-danger">
                  <MapPin className="w-6 h-6 animate-pulse" />
                </div>
              </div>

              <div className="glass-panel p-6 rounded-2xl border border-brand-border shadow-lg flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Active Requests</span>
                  <span className="text-3xl font-extrabold text-white block">
                    {requests.filter(r => r.status !== 'FULFILLED' && r.status !== 'CANCELLED').length}
                  </span>
                </div>
                <div className="w-12 h-12 rounded-xl bg-amber-950/40 border border-amber-900 flex items-center justify-center text-brand-warning">
                  <AlertCircle className="w-6 h-6" />
                </div>
              </div>

              <div className="glass-panel p-6 rounded-2xl border border-brand-border shadow-lg flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Rations Stocked</span>
                  <span className="text-3xl font-extrabold text-white block">{totalRations}</span>
                </div>
                <div className="w-12 h-12 rounded-xl bg-blue-950/40 border border-blue-900 flex items-center justify-center text-brand-primary">
                  <Package className="w-6 h-6" />
                </div>
              </div>

              <div className="glass-panel p-6 rounded-2xl border border-brand-border shadow-lg flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Rescue Responders</span>
                  <span className="text-3xl font-extrabold text-white block">
                    {crews.filter(c => c.availability).length} / {crews.length}
                  </span>
                </div>
                <div className="w-12 h-12 rounded-xl bg-emerald-950/40 border border-emerald-900 flex items-center justify-center text-brand-success">
                  <Users className="w-6 h-6" />
                </div>
              </div>
            </div>

            {/* Central Dashboard Layout Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Disaster Heatmap & Active Requests (Left 2 Columns) */}
              <div className="lg:col-span-2 space-y-8">
                
                {/* Active Critical Zones */}
                <div className="glass-panel p-6 rounded-2xl border border-brand-border">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="font-extrabold text-base text-white tracking-tight flex items-center gap-2">
                      <Map className="w-5 h-5 text-brand-danger" />
                      <span>Crisis Area Vectors</span>
                    </h3>
                    <span className="text-[10px] bg-red-950 text-red-400 font-bold px-2 py-0.5 rounded-full">LIVE FEED</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {regions.filter(r => r.status !== 'SAFE').map(region => (
                      <div key={region.id} className="p-4 bg-brand-card rounded-xl border border-brand-border hover:border-slate-700 transition-all flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <span className={`w-2.5 h-2.5 rounded-full ${region.status === 'ACTIVE_DISASTER' ? 'bg-red-500' : 'bg-amber-500'} animate-pulse`}></span>
                            <h4 className="font-bold text-sm text-white truncate">{region.regionName}</h4>
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono block mb-1">GPS: {region.gpsCoordinates}</span>
                          <span className="text-[10px] text-slate-400 block">Affected Population: <strong className="text-white">{region.populationAffected.toLocaleString()}</strong></span>
                        </div>
                        <div className="mt-4 flex items-center justify-between border-t border-brand-border pt-3">
                          <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${region.riskLevel === 'CRITICAL' ? 'bg-red-950 text-red-300' : 'bg-amber-950 text-amber-300'}`}>
                            {region.riskLevel} Risk
                          </span>
                          <button 
                            onClick={() => { setActiveTab('regions'); setSearchQuery(region.regionName); }}
                            className="text-[10px] text-brand-primary hover:underline flex items-center gap-1 font-semibold"
                          >
                            <span>Inspect Zone</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Emergency Crisis Requests */}
                <div className="glass-panel p-6 rounded-2xl border border-brand-border">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="font-extrabold text-base text-white tracking-tight flex items-center gap-2">
                      <AlertCircle className="w-5 h-5 text-brand-warning" />
                      <span>Crisis Requests Dispatch Matrix</span>
                    </h3>
                    <button 
                      onClick={() => setActiveTab('requests')} 
                      className="text-xs text-brand-primary hover:underline font-semibold"
                    >
                      View All
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-brand-border text-slate-400 uppercase tracking-wider font-semibold">
                          <th className="pb-3">Disaster Type</th>
                          <th className="pb-3">Location</th>
                          <th className="pb-3">Priority</th>
                          <th className="pb-3">Requirement</th>
                          <th className="pb-3">Status</th>
                          <th className="pb-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-border text-slate-300">
                        {requests.slice(0, 4).map(req => (
                          <tr key={req.id} className="hover:bg-brand-card/50 transition-all">
                            <td className="py-3 font-semibold text-white max-w-[150px] truncate">{req.disasterType}</td>
                            <td className="py-3">{req.affectedArea?.regionName || 'Zone'}</td>
                            <td className="py-3">
                              <span className={`px-2 py-0.5 rounded-md font-bold text-[9px] uppercase tracking-wider ${
                                req.priorityLevel === 'CRITICAL' ? 'bg-red-950 text-red-300' :
                                req.priorityLevel === 'HIGH' ? 'bg-amber-950/80 text-amber-300' :
                                'bg-slate-800 text-slate-300'
                              }`}>
                                {req.priorityLevel}
                              </span>
                            </td>
                            <td className="py-3">
                              {req.requiredResources.map((res, i) => (
                                <span key={i} className="text-white block font-mono text-[10px]">
                                  {res.quantity} {res.type}
                                </span>
                              ))}
                            </td>
                            <td className="py-3">
                              <span className="text-[10px] font-bold text-brand-warning bg-amber-950/10 px-2 py-0.5 rounded-full border border-amber-900/30">
                                {req.status}
                              </span>
                            </td>
                            <td className="py-3 text-right">
                              {req.status === 'PENDING' && (
                                <button 
                                  onClick={() => handleOpenMatchingEngine(req)}
                                  className="bg-brand-primary/20 text-brand-primary border border-brand-primary/30 hover:bg-brand-primary hover:text-white px-2.5 py-1 rounded-lg font-bold text-[10px] flex items-center gap-1.5 transition-all ml-auto"
                                >
                                  <Sparkles className="w-3.5 h-3.5" />
                                  <span>Automate Match</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>

              {/* Sidebar Feed (Right 1 Column) */}
              <div className="space-y-8">
                
                {/* System Activity Timeline */}
                <div className="glass-panel p-6 rounded-2xl border border-brand-border">
                  <h3 className="font-extrabold text-base text-white tracking-tight flex items-center gap-2 mb-6">
                    <Clock className="w-5 h-5 text-brand-info" />
                    <span>Inventory Logs Audit Trail</span>
                  </h3>

                  <div className="space-y-4">
                    {recentLogs.map((log, i) => (
                      <div key={i} className="flex gap-3 text-xs leading-relaxed border-l border-brand-border pl-4 relative">
                        <div className="absolute -left-1.5 top-1.5 w-3 h-3 rounded-full bg-brand-border border-2 border-brand-dark"></div>
                        <div>
                          <p className="text-slate-300">
                            <strong className="text-white">{log.user}</strong> ({log.role}) triggered <strong>{log.action}</strong>
                          </p>
                          <p className="text-slate-400 text-[10px] mt-0.5">{log.details}</p>
                          <span className="text-[9px] text-slate-500 font-mono block mt-1">
                            {new Date(log.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Notifications Alert Center */}
                <div className="glass-panel p-6 rounded-2xl border border-brand-border">
                  <h3 className="font-extrabold text-base text-white tracking-tight flex items-center gap-2 mb-6">
                    <AlertTriangle className="w-5 h-5 text-brand-warning" />
                    <span>Crisis Notification Center</span>
                  </h3>

                  <div className="space-y-3">
                    {notifications.map(notif => (
                      <div key={notif.id} className={`p-3 rounded-xl border flex gap-3 ${
                        notif.type === 'ALERT' ? 'bg-red-950/10 border-red-900/30' :
                        notif.type === 'WARNING' ? 'bg-amber-950/10 border-amber-900/30' :
                        'bg-slate-900/40 border-slate-800'
                      }`}>
                        <div className={`w-2 h-2 rounded-full mt-1 shrink-0 ${
                          notif.type === 'ALERT' ? 'bg-brand-danger animate-pulse' :
                          notif.type === 'WARNING' ? 'bg-brand-warning' :
                          'bg-brand-primary'
                        }`}></div>
                        <div>
                          <h4 className="font-bold text-xs text-white leading-none mb-1">{notif.title}</h4>
                          <p className="text-[10px] text-slate-400 leading-snug">{notif.message}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

            </div>

          </div>
        )}

        {/* ----------------- TAB: REGIONS ----------------- */}
        {activeTab === 'regions' && (
          <div className="glass-panel p-6 rounded-2xl border border-brand-border">
            <h3 className="font-extrabold text-lg text-white mb-6">Central Locations Directory</h3>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-brand-border text-slate-400 uppercase tracking-wider font-semibold">
                    <th className="pb-3">Region Name</th>
                    <th className="pb-3">GPS Coordinates</th>
                    <th className="pb-3">Affected Population</th>
                    <th className="pb-3">Risk Level</th>
                    <th className="pb-3">Disaster Status</th>
                    {user.role === 'ADMIN' && <th className="pb-3 text-right">Delete DDL</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border text-slate-300">
                  {regions.filter(r => r.regionName.toLowerCase().includes(searchQuery.toLowerCase())).map(region => (
                    <tr key={region.id} className="hover:bg-brand-card/50 transition-all">
                      <td className="py-3.5 font-semibold text-white">{region.regionName}</td>
                      <td className="py-3.5 font-mono">{region.gpsCoordinates}</td>
                      <td className="py-3.5">{region.populationAffected.toLocaleString()}</td>
                      <td className="py-3.5">
                        <span className={`px-2.5 py-0.5 rounded-md font-bold text-[9px] uppercase tracking-wider ${
                          region.riskLevel === 'CRITICAL' ? 'bg-red-950 text-red-300' :
                          region.riskLevel === 'HIGH' ? 'bg-amber-950 text-amber-300' :
                          region.riskLevel === 'MEDIUM' ? 'bg-blue-950 text-blue-300' :
                          'bg-emerald-950 text-emerald-300'
                        }`}>
                          {region.riskLevel}
                        </span>
                      </td>
                      <td className="py-3.5">
                        <span className={`px-2.5 py-0.5 rounded-full font-bold text-[9px] uppercase tracking-wider ${
                          region.status === 'ACTIVE_DISASTER' ? 'bg-red-500/10 text-red-400 border border-red-900/30' :
                          region.status === 'WARNING' ? 'bg-amber-500/10 text-amber-400 border border-amber-900/30' :
                          'bg-slate-800 text-slate-400'
                        }`}>
                          {region.status}
                        </span>
                      </td>
                      {user.role === 'ADMIN' && (
                        <td className="py-3.5 text-right">
                          <button 
                            onClick={() => handleDelete('locations', region.id)}
                            className="p-1.5 bg-red-950/20 text-red-400 hover:bg-red-500 hover:text-white rounded-lg transition-all"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ----------------- TAB: RESOURCES ----------------- */}
        {activeTab === 'resources' && (
          <div className="glass-panel p-6 rounded-2xl border border-brand-border">
            <h3 className="font-extrabold text-lg text-white mb-6">Aid inventory Logs & Stock</h3>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-brand-border text-slate-400 uppercase tracking-wider font-semibold">
                    <th className="pb-3">Resource Type</th>
                    <th className="pb-3">Quantity</th>
                    <th className="pb-3">Storage Hub Region</th>
                    <th className="pb-3 text-right">Stock Status</th>
                    <th className="pb-3 text-right">Relational Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border text-slate-300">
                  {resources.filter(r => r.type.toLowerCase().includes(searchQuery.toLowerCase())).map(res => (
                    <tr key={res.id} className="hover:bg-brand-card/50 transition-all">
                      <td className="py-3.5 font-bold text-white flex items-center gap-2">
                        <Package className="w-4 h-4 text-brand-primary" />
                        <span>{res.type}</span>
                      </td>
                      <td className="py-3.5 font-semibold text-white">{res.quantity} <span className="text-slate-400 font-normal">{res.unit}</span></td>
                      <td className="py-3.5">{res.location?.regionName || 'Warehouse'}</td>
                      <td className="py-3.5 text-right">
                        <span className={`px-2.5 py-0.5 rounded-full font-bold text-[9px] uppercase tracking-wider ${
                          res.status === 'AVAILABLE' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-900/30' :
                          res.status === 'LOW_STOCK' ? 'bg-red-500/10 text-red-400 border border-red-900/30 animate-pulse' :
                          'bg-slate-800 text-slate-400'
                        }`}>
                          {res.status}
                        </span>
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="flex items-center gap-2 justify-end">
                          <button 
                            onClick={() => handleAdjustStock(res)}
                            className="bg-brand-primary/20 text-brand-primary border border-brand-primary/30 hover:bg-brand-primary hover:text-white px-2 py-1 rounded-lg font-bold text-[9px] transition-all flex items-center gap-1"
                            title="Adjust quantity to fire low_stock trigger"
                          >
                            <Sliders className="w-3 h-3" />
                            <span>Adjust</span>
                          </button>
                          {user.role === 'ADMIN' && (
                            <button 
                              onClick={() => handleDelete('resources', res.id)}
                              className="p-1.5 bg-red-950/20 text-red-400 hover:bg-red-500 hover:text-white rounded-lg transition-all"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ----------------- TAB: CREWS ----------------- */}
        {activeTab === 'crews' && (
          <div className="glass-panel p-6 rounded-2xl border border-brand-border">
            <h3 className="font-extrabold text-lg text-white mb-6">Rescue Specialists & Volunteers</h3>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-brand-border text-slate-400 uppercase tracking-wider font-semibold">
                    <th className="pb-3">Personnel Name</th>
                    <th className="pb-3">Operational Skills</th>
                    <th className="pb-3">Contact</th>
                    <th className="pb-3">Assigned Region</th>
                    <th className="pb-3">Deployment Availability</th>
                    {user.role === 'ADMIN' && <th className="pb-3 text-right">Delete DDL</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border text-slate-300">
                  {crews.filter(c => c.name.toLowerCase().includes(searchQuery.toLowerCase())).map(crew => (
                    <tr key={crew.id} className="hover:bg-brand-card/50 transition-all">
                      <td className="py-3.5 font-semibold text-white">{crew.name}</td>
                      <td className="py-3.5 max-w-[200px] truncate">{crew.skills}</td>
                      <td className="py-3.5 font-mono">{crew.contactDetails}</td>
                      <td className="py-3.5">{crew.assignedRegion?.regionName || 'Central Warehouse'}</td>
                      <td className="py-3.5">
                        <button 
                          onClick={() => handleToggleCrewAvailability(crew)}
                          className={`px-2.5 py-0.5 rounded-full font-bold text-[9px] uppercase tracking-wider hover:opacity-80 active:scale-95 transition-all ${
                            crew.availability ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-900/30' : 'bg-amber-500/10 text-amber-400 border border-amber-900/30'
                          }`}
                          title="Click to toggle availability status and test trigger updates"
                        >
                          {crew.availability ? 'AVAILABLE' : 'DEPLOYED'}
                        </button>
                      </td>
                      {user.role === 'ADMIN' && (
                        <td className="py-3.5 text-right">
                          <button 
                            onClick={() => handleDelete('personnel', crew.id)}
                            className="p-1.5 bg-red-950/20 text-red-400 hover:bg-red-500 hover:text-white rounded-lg transition-all"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ----------------- TAB: REQUESTS ----------------- */}
        {activeTab === 'requests' && (
          <div className="glass-panel p-6 rounded-2xl border border-brand-border">
            <h3 className="font-extrabold text-lg text-white mb-6">Crisis Emergency Incidents</h3>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-brand-border text-slate-400 uppercase tracking-wider font-semibold">
                    <th className="pb-3">Disaster Incident</th>
                    <th className="pb-3">Region Affected</th>
                    <th className="pb-3">Priority Level</th>
                    <th className="pb-3">Aid Requirements</th>
                    <th className="pb-3">Workflow Status</th>
                    <th className="pb-3 text-right">Matching AI Engine</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border text-slate-300">
                  {requests.filter(r => r.disasterType.toLowerCase().includes(searchQuery.toLowerCase())).map(req => (
                    <tr key={req.id} className="hover:bg-brand-card/50 transition-all">
                      <td className="py-3.5 font-semibold text-white">{req.disasterType}</td>
                      <td className="py-3.5">{req.affectedArea?.regionName || 'Affected Zone'}</td>
                      <td className="py-3.5">
                        <span className={`px-2.5 py-0.5 rounded-md font-bold text-[9px] uppercase tracking-wider ${
                          req.priorityLevel === 'CRITICAL' ? 'bg-red-950 text-red-300' :
                          req.priorityLevel === 'HIGH' ? 'bg-amber-950 text-amber-300' :
                          'bg-slate-800 text-slate-300'
                        }`}>
                          {req.priorityLevel}
                        </span>
                      </td>
                      <td className="py-3.5">
                        {req.requiredResources.map((res, i) => (
                          <span key={i} className="text-white block font-mono text-[10px]">
                            {res.quantity} {res.type}
                          </span>
                        ))}
                      </td>
                      <td className="py-3.5 font-bold">{req.status}</td>
                      <td className="py-3.5 text-right">
                        {req.status === 'PENDING' ? (
                          <button 
                            onClick={() => handleOpenMatchingEngine(req)}
                            className="bg-brand-primary hover:bg-blue-600 text-white px-3 py-1.5 rounded-xl font-bold text-[10px] flex items-center gap-1.5 transition-all ml-auto shadow-md"
                          >
                            <Sparkles className="w-3.5 h-3.5 animate-bounce" />
                            <span>Automated Suggestion</span>
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-500 font-semibold italic">Allocated</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ----------------- TAB: DISPATCHES ----------------- */}
        {activeTab === 'dispatches' && (
          <div className="glass-panel p-6 rounded-2xl border border-brand-border">
            <h3 className="font-extrabold text-lg text-white mb-6">Aid Dispatch Logs & Allocations</h3>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-brand-border text-slate-400 uppercase tracking-wider font-semibold">
                    <th className="pb-3">Crisis Target</th>
                    <th className="pb-3">Supply Pack Type</th>
                    <th className="pb-3">Officer Assigned</th>
                    <th className="pb-3">Allocated Qty</th>
                    <th className="pb-3">Dispatch DDL Status</th>
                    <th className="pb-3 text-right">Deployment Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border text-slate-300">
                  {allocations.filter(a => (a.request?.disasterType || '').toLowerCase().includes(searchQuery.toLowerCase())).map(alloc => (
                    <tr key={alloc.id} className="hover:bg-brand-card/50 transition-all">
                      <td className="py-3.5 font-semibold text-white max-w-[200px] truncate">
                        {alloc.request?.disasterType || 'Inter-Agency Aid Deployment'}
                        <span className="text-slate-400 text-[10px] block font-normal">{alloc.request?.affectedArea?.regionName || 'Assigned Zone'}</span>
                      </td>
                      <td className="py-3.5">
                        {alloc.resource?.type}
                        <span className="text-slate-500 text-[10px] block font-mono">From {alloc.resource?.location?.regionName}</span>
                      </td>
                      <td className="py-3.5">{alloc.assignedPersonnel?.name || 'Unassigned Volunteer'}</td>
                      <td className="py-3.5 font-semibold text-white">{alloc.quantityAllocated} <span className="text-slate-400 font-normal">{alloc.resource?.unit}</span></td>
                      <td className="py-3.5">
                        <span className={`px-2.5 py-0.5 rounded-full font-bold text-[9px] uppercase tracking-wider ${
                          alloc.dispatchStatus === 'DELIVERED' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-900/30' :
                          alloc.dispatchStatus === 'DISPATCHED' ? 'bg-blue-500/10 text-blue-400 border border-blue-900/30' :
                          'bg-slate-800 text-slate-400'
                        }`}>
                          {alloc.dispatchStatus}
                        </span>
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="flex items-center gap-2 justify-end">
                          {alloc.dispatchStatus === 'PENDING' && (
                            <button 
                              onClick={() => handleDispatch(alloc.id)}
                              className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-3 py-1.5 rounded-xl text-[10px] flex items-center gap-1 transition-all"
                            >
                              <Truck className="w-3.5 h-3.5" />
                              <span>Dispatch</span>
                            </button>
                          )}
                          {alloc.dispatchStatus === 'DISPATCHED' && (
                            <button 
                              onClick={() => handleDeliver(alloc.id)}
                              className="bg-brand-success hover:bg-emerald-500 text-white font-bold px-3 py-1.5 rounded-xl text-[10px] flex items-center gap-1 transition-all"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>Complete</span>
                            </button>
                          )}
                          {user.role === 'ADMIN' && (
                            <button 
                              onClick={() => handleDelete('allocations', alloc.id)}
                              className="p-1.5 bg-red-950/20 text-red-400 hover:bg-red-500 hover:text-white rounded-lg transition-all"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </main>

      {/* =========================================================================
         7. FORM MODALS
      ========================================================================= */}

      {/* Region Modal */}
      {showRegionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-6">
          <div className="w-full max-w-md bg-brand-card border border-brand-border rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-base text-white">Declare Disaster Tracking Region</h3>
              <button onClick={() => setShowRegionModal(false)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleAddRegion} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold mb-1">Region Name</label>
                <input type="text" required value={regionForm.regionName} onChange={e => setRegionForm({...regionForm, regionName: e.target.value})} className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3 py-2 text-white" placeholder="e.g. South Hill District" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1">GPS Coordinates</label>
                  <input type="text" required value={regionForm.gpsCoordinates} onChange={e => setRegionForm({...regionForm, gpsCoordinates: e.target.value})} className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3 py-2 text-white" placeholder="10.87, 79.13" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Population Impacted</label>
                  <input type="number" required value={regionForm.populationAffected} onChange={e => setRegionForm({...regionForm, populationAffected: Number(e.target.value)})} className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3 py-2 text-white" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1">Risk Assessment</label>
                  <select value={regionForm.riskLevel} onChange={e => setRegionForm({...regionForm, riskLevel: e.target.value})} className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3 py-2 text-white">
                    <option value="LOW">Low Risk</option>
                    <option value="MEDIUM">Medium Risk</option>
                    <option value="HIGH">High Risk</option>
                    <option value="CRITICAL">Critical Crisis</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Disaster Status</label>
                  <select value={regionForm.status} onChange={e => setRegionForm({...regionForm, status: e.target.value})} className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3 py-2 text-white">
                    <option value="SAFE">Safe / Normal</option>
                    <option value="WARNING">Warning Active</option>
                    <option value="ACTIVE_DISASTER">Active Disaster Event</option>
                  </select>
                </div>
              </div>
              <button type="submit" className="w-full bg-brand-primary hover:bg-blue-600 text-white font-bold py-2.5 rounded-xl transition-all shadow-lg text-xs mt-4">Save Region DDL</button>
            </form>
          </div>
        </div>
      )}

      {/* Resource Modal */}
      {showResourceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-6">
          <div className="w-full max-w-md bg-brand-card border border-brand-border rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-base text-white">Log Central Aid Inventory</h3>
              <button onClick={() => setShowResourceModal(false)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleAddResource} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1">Supply Type</label>
                  <select value={resourceForm.type} onChange={e => setResourceForm({...resourceForm, type: e.target.value})} className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3 py-2 text-white">
                    <option value="FOOD">Food Supplies</option>
                    <option value="WATER">Water Supplies</option>
                    <option value="MEDICAL">Medical Packs</option>
                    <option value="SHELTER">Tents / Shelter</option>
                    <option value="CLOTHING">Clothing Bundles</option>
                    <option value="VEHICLE">Rescue Vehicles</option>
                    <option value="TOOLS">Field Tools</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Units (e.g. Liters, Kits)</label>
                  <input type="text" required value={resourceForm.unit} onChange={e => setResourceForm({...resourceForm, unit: e.target.value})} className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3 py-2 text-white" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1">Initial Quantity</label>
                  <input type="number" required value={resourceForm.quantity} onChange={e => setResourceForm({...resourceForm, quantity: Number(e.target.value)})} className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Storage Region Node</label>
                  <select required value={resourceForm.locationId} onChange={e => setResourceForm({...resourceForm, locationId: e.target.value})} className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3 py-2 text-white">
                    <option value="">Choose Node...</option>
                    {regions.map(r => (
                      <option key={r.id} value={r.id}>{r.regionName}</option>
                    ))}
                  </select>
                </div>
              </div>
              <button type="submit" className="w-full bg-brand-primary hover:bg-blue-600 text-white font-bold py-2.5 rounded-xl transition-all shadow-lg text-xs mt-4">Save Supply DDL</button>
            </form>
          </div>
        </div>
      )}

      {/* Crew Modal */}
      {showCrewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-6">
          <div className="w-full max-w-md bg-brand-card border border-brand-border rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-base text-white">Enlist Rescue Crew Profile</h3>
              <button onClick={() => setShowCrewModal(false)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleAddCrew} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold mb-1">Full Name</label>
                <input type="text" required value={crewForm.name} onChange={e => setCrewForm({...crewForm, name: e.target.value})} className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3 py-2 text-white" placeholder="Marcus Aurelius" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Skills & Certifications</label>
                <input type="text" required value={crewForm.skills} onChange={e => setCrewForm({...crewForm, skills: e.target.value})} className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3 py-2 text-white" placeholder="First Aid, Water Rescue" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1">Contact Details</label>
                  <input type="text" required value={crewForm.contactDetails} onChange={e => setCrewForm({...crewForm, contactDetails: e.target.value})} className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3 py-2 text-white" placeholder="+91-98765..." />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Assigned Base region</label>
                  <select required value={crewForm.assignedRegionId} onChange={e => setCrewForm({...crewForm, assignedRegionId: e.target.value})} className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3 py-2 text-white">
                    <option value="">Choose Node...</option>
                    {regions.map(r => (
                      <option key={r.id} value={r.id}>{r.regionName}</option>
                    ))}
                  </select>
                </div>
              </div>
              <button type="submit" className="w-full bg-brand-primary hover:bg-blue-600 text-white font-bold py-2.5 rounded-xl transition-all shadow-lg text-xs mt-4">Save Crew DDL</button>
            </form>
          </div>
        </div>
      )}

      {/* Request Modal */}
      {showRequestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-6">
          <div className="w-full max-w-md bg-brand-card border border-brand-border rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-base text-white">Report Emergency Crisis Event</h3>
              <button onClick={() => setShowRequestModal(false)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleAddRequest} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold mb-1">Disaster / Crisis Type</label>
                <input type="text" required value={requestForm.disasterType} onChange={e => setRequestForm({...requestForm, disasterType: e.target.value})} className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3 py-2 text-white" placeholder="e.g. Cloudburst Landslide Response" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1">Affected Region Zone</label>
                  <select required value={requestForm.affectedAreaId} onChange={e => setRequestForm({...requestForm, affectedAreaId: e.target.value})} className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3 py-2 text-white">
                    <option value="">Choose Region...</option>
                    {regions.map(r => (
                      <option key={r.id} value={r.id}>{r.regionName}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Priority Scale</label>
                  <select value={requestForm.priorityLevel} onChange={e => setRequestForm({...requestForm, priorityLevel: e.target.value as any})} className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3 py-2 text-white">
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High Priority</option>
                    <option value="CRITICAL">Critical Immediate</option>
                  </select>
                </div>
              </div>
              <div className="border-t border-brand-border pt-4 mt-2">
                <h4 className="font-bold text-xs text-white mb-2">Emergency Aid Requirement</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold mb-1">Required Material</label>
                    <select value={requestForm.requiredType} onChange={e => setRequestForm({...requestForm, requiredType: e.target.value})} className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3 py-2 text-white">
                      <option value="FOOD">Food Supplies</option>
                      <option value="WATER">Water Supplies</option>
                      <option value="MEDICAL">Medical Packs</option>
                      <option value="SHELTER">Tents / Shelter</option>
                      <option value="CLOTHING">Clothing Bundles</option>
                      <option value="VEHICLE">Rescue Vehicles</option>
                      <option value="TOOLS">Field Tools</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Required Quantity</label>
                    <input type="number" required value={requestForm.requiredQty} onChange={e => setRequestForm({...requestForm, requiredQty: Number(e.target.value)})} className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3 py-2 text-white" />
                  </div>
                </div>
              </div>
              <button type="submit" className="w-full bg-brand-primary hover:bg-blue-600 text-white font-bold py-2.5 rounded-xl transition-all shadow-lg text-xs mt-4">Save Crisis Request DDL</button>
            </form>
          </div>
        </div>
      )}

      {/* Allocation Modal */}
      {showAllocationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-6">
          <div className="w-full max-w-md bg-brand-card border border-brand-border rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-base text-white">Manual Resource Allocation</h3>
              <button onClick={() => setShowAllocationModal(false)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleAddAllocation} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold mb-1">Select Active Crisis Request</label>
                <select required value={allocationForm.requestId} onChange={e => setAllocationForm({...allocationForm, requestId: e.target.value})} className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3 py-2 text-white">
                  <option value="">Select Crisis...</option>
                  {requests.filter(r => r.status === 'PENDING').map(r => (
                    <option key={r.id} value={r.id}>{r.disasterType} ({r.affectedArea?.regionName})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Select Available Aid Inventory Pack</label>
                <select required value={allocationForm.resourceId} onChange={e => setAllocationForm({...allocationForm, resourceId: e.target.value})} className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3 py-2 text-white">
                  <option value="">Select Supply...</option>
                  {resources.filter(r => r.quantity > 0).map(r => (
                    <option key={r.id} value={r.id}>{r.type} - Available: {r.quantity} ({r.location?.regionName || 'Warehouse'})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1">Allocate Quantity</label>
                  <input type="number" required value={allocationForm.quantityAllocated} onChange={e => setAllocationForm({...allocationForm, quantityAllocated: Number(e.target.value)})} className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Assign Rescue Specialist</label>
                  <select value={allocationForm.assignedPersonnelId} onChange={e => setAllocationForm({...allocationForm, assignedPersonnelId: e.target.value})} className="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3 py-2 text-white">
                    <option value="">Leave Unassigned...</option>
                    {crews.filter(c => c.availability).map(c => (
                      <option key={c.id} value={c.id}>{c.name} ({c.skills})</option>
                    ))}
                  </select>
                </div>
              </div>
              <button type="submit" className="w-full bg-brand-primary hover:bg-blue-600 text-white font-bold py-2.5 rounded-xl transition-all shadow-lg text-xs mt-4">Save Allocation Log</button>
            </form>
          </div>
        </div>
      )}

      {/* Auto-matching AI engine overlay */}
      {selectedRequestForMatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-6">
          <div className="w-full max-w-2xl bg-brand-card border border-brand-border rounded-3xl p-8 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500 opacity-5 rounded-full blur-3xl"></div>
            
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-brand-border">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-brand-primary animate-pulse" />
                <h3 className="font-extrabold text-lg text-white">Aid Auto-Allocation Suggestions Engine</h3>
              </div>
              <button onClick={() => setSelectedRequestForMatch(null)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>

            <div className="space-y-6">
              <div className="p-4 bg-brand-card rounded-2xl border border-brand-border">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Target Emergency Incident</span>
                <h4 className="font-extrabold text-base text-white">{selectedRequestForMatch.disasterType}</h4>
                <p className="text-xs text-slate-400 mt-1">Region Zone: <strong className="text-white">{selectedRequestForMatch.affectedArea?.regionName || 'Incident Region'}</strong> | Crisis Priority: <strong className="text-brand-danger">{selectedRequestForMatch.priorityLevel}</strong></p>
              </div>

              {loadingSuggestions ? (
                <div className="py-12 flex flex-col items-center justify-center gap-3">
                  <RefreshCw className="w-8 h-8 text-brand-primary animate-spin" />
                  <p className="text-xs text-slate-400">Scanning Central Inventory Relational DB Tables...</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <h4 className="font-extrabold text-xs text-slate-300 uppercase tracking-wider">Algorithmic Resource Allocations suggested:</h4>
                  
                  <div className="space-y-3 max-h-72 overflow-y-auto pr-2">
                    {matchingSuggestions.map((sugg, i) => (
                      <div key={i} className="p-4 bg-[#0b0f19] border border-brand-border rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <span className="text-[9px] bg-blue-950/40 text-blue-300 font-bold px-1.5 py-0.5 rounded-md border border-blue-900/30 uppercase tracking-wider font-mono">
                            {sugg.requiredType} Matcher
                          </span>
                          
                          {sugg.suggestedResource ? (
                            <div>
                              <p className="text-xs text-slate-300">
                                Source: <strong className="text-white">{sugg.suggestedResource.location} Hub</strong>
                              </p>
                              <p className="text-[10px] text-slate-400">
                                Allocated: <strong className="text-brand-success">{sugg.allocatedQuantity}</strong> units / Available: {sugg.suggestedResource.quantityAvailable} {sugg.suggestedResource.unit}
                              </p>
                              {sugg.suggestedPersonnel && (
                                <p className="text-[10px] text-brand-info">
                                  Assigned Specialist: <strong>{sugg.suggestedPersonnel.name}</strong> ({sugg.suggestedPersonnel.skills})
                                </p>
                              )}
                            </div>
                          ) : (
                            <p className="text-xs text-brand-danger font-semibold">No active matching inventory currently stocked in database.</p>
                          )}
                        </div>

                        {sugg.suggestedResource && (
                          <button 
                            onClick={() => handleAcceptMatchingSuggestion(sugg)}
                            className="bg-brand-primary hover:bg-blue-600 text-white font-bold px-4 py-2 rounded-xl text-[10px] shadow-md flex items-center gap-1 shrink-0 self-start sm:self-center"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Confirm Match</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
