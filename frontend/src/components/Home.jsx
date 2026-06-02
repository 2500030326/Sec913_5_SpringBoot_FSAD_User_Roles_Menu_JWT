import React, { useEffect, useState } from 'react';
import './Home.css';
import { apibaseurl, callApi, imgurl } from '../lib';
import ProgressBar from './ProgressBar';

const Home = () => {
    const [fullname, setFullname] = useState("");
    const [isProgress, setIsProgress] = useState("");
    const [activeMenu, setActiveMenu] = useState("Roles");
    const [visibleMenus, setVisibleMenus] = useState([]);
    const [roleName, setRoleName] = useState("");
    const [menuName, setMenuName] = useState("");
    const [selectedRole, setSelectedRole] = useState("");
    const [selectedMenus, setSelectedMenus] = useState([]);
    const [users, setUsers] = useState([]);
    const [roles, setRoles] = useState([]);
    const [menus, setMenus] = useState([]);
    const [roleMappings, setRoleMappings] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [overdueTasks, setOverdueTasks] = useState([]);
    const [showOverduePopup, setShowOverduePopup] = useState(false);
    const [taskName, setTaskName] = useState("");
    const [taskDescription, setTaskDescription] = useState("");
    const [taskAssignedto, setTaskAssignedto] = useState("");
    const [selectedTaskId, setSelectedTaskId] = useState("");
    const [taskDate, setTaskDate] = useState("");
    const [taskHours, setTaskHours] = useState("");
    const [taskMinutes, setTaskMinutes] = useState("");
    const [projects, setProjects] = useState([]);
    const [projectName, setProjectName] = useState("");
    const [projectDescription, setProjectDescription] = useState("");
    const [selectedProjectId, setSelectedProjectId] = useState("");
    const [projectMappedTo, setProjectMappedTo] = useState("");
    const sideMenus = [
        { menu: "Dashboard", icon: "dashboard.png" },
        { menu: "My Task", icon: "mytask.png" },
        { menu: "Task Manager", icon: "taskmanager.png" },
        { menu: "User Manager", icon: "usermanager.png" },
        { menu: "My Profile", icon: "myprofile.png" }
    ];
    const defaultRoles = [
        { role: 1, rolename: "User" },
        { role: 2, rolename: "Manager" },
        { role: 3, rolename: "Admin" }
    ];

    useEffect(()=>{
        const token = localStorage.getItem("token");
        if(!token)
            logout();
        else{
            Promise.resolve().then(() => {
                setIsProgress(true);
                callApi("GET", apibaseurl + "/authservice/uinfo", null, null, loadUinfo, token);
            });
        }
        loadProjects();
    }, []);

    useEffect(()=>{
        if(activeMenu === "User Manager" || activeMenu === "Roles"){
            loadUsers();
        }
        if(activeMenu === "Roles"){
            loadRoles();
            loadMenus();
            loadRoleMappings();
        }
        if(activeMenu === "My Task"){
            loadTasks();
            loadUsers();
        }
        if(activeMenu === "Task Manager"){
            loadTasks();
            loadUsers();
        }
        if(normalizeMenuName(activeMenu) === "projectmanager"){
            loadProjects();
        }
    }, [activeMenu]);

    function getToken(){
        return localStorage.getItem("token") || "";
    }

    function loadUinfo(res){
        setIsProgress(false);
        if(res.code != 200)
            return;
        setFullname(res.fullname);
        const userMenus = buildVisibleMenus(res.menulist || [], res.role);
        setVisibleMenus(userMenus);
        if(userMenus.length > 0 && !userMenus.some((menu)=> menu.menu === activeMenu)){
            setActiveMenu(userMenus[0].menu);
        }
    }

    function logout(){
        localStorage.clear();
        window.location.replace("/");
    }

    function loadUsers(){
        setIsProgress(true);
        callApi("GET", apibaseurl + "/authservice/listusers", null, null, loadUsersResponse, getToken());
    }

    function loadUsersResponse(res){
        setIsProgress(false);
        if(res.code != 200)
            alert(res.message);
        else
            setUsers(res.users);
    }

    function loadRoles(){
        callApi("GET", apibaseurl + "/roles", null, null, loadRolesResponse, getToken());
    }

    function loadRolesResponse(res){
        if(res.code != 200)
            alert(res.message);
        else
            setRoles(res.roles || []);
    }

    function loadMenus(){
        callApi("GET", apibaseurl + "/menus", null, null, loadMenusResponse, getToken());
    }

    function loadMenusResponse(res){
        if(res.code != 200)
            alert(res.message);
        else
            setMenus(res.menus || []);
    }

    function loadRoleMappings(){
        callApi("GET", apibaseurl + "/role-mappings", null, null, loadRoleMappingsResponse, getToken());
    }

    function loadRoleMappingsResponse(res){
        if(res.code != 200)
            alert(res.message);
        else
            setRoleMappings(res.mappings || []);
    }

    function normalizeMenuName(menuName){
        return String(menuName || "").replace(/\s+/g, "").toLowerCase();
    }

    function getMenuIcon(menuName, icon){
        if(icon && icon !== "default.png")
            return icon;

        const knownMenu = sideMenus.find((menu)=> normalizeMenuName(menu.menu) === normalizeMenuName(menuName));
        return knownMenu ? knownMenu.icon : "dashboard.png";
    }

    function buildVisibleMenus(menuList, role){
        const mappedMenus = menuList.map((menu)=>({
            ...menu,
            menu: menu.menu || menu.menuname || "",
            icon: getMenuIcon(menu.menu || menu.menuname, menu.icon)
        })).filter((menu)=> menu.menu !== "");

        if(Number(role) === 3){
            const adminMenus = [...sideMenus];
            mappedMenus.forEach((menu)=>{
                if(!adminMenus.some((item)=> normalizeMenuName(item.menu) === normalizeMenuName(menu.menu)))
                    adminMenus.push(menu);
            });
            return adminMenus;
        }

        return mappedMenus.length > 0 ? mappedMenus : sideMenus;
    }

    function loadTasks(){
        setIsProgress(true);
        callApi("GET", apibaseurl + "/tasks", null, null, loadTasksResponse, getToken());
    }

    function loadTasksResponse(res){
        setIsProgress(false);
        if(res.code != 200)
            alert(res.message);
        else {
            const nextTasks = res.tasks || [];
            setTasks(nextTasks);
            const overdue = nextTasks.filter((task)=>isTaskOverdue(task));
            setOverdueTasks(overdue);
            setShowOverduePopup(overdue.length > 0 && normalizeMenuName(activeMenu) === "mytask");
        }
    }

    function isTaskOverdue(task){
        if(!task || Number(task.status) === 2)
            return false;
        if(!task.taskdate)
            return false;
        const dueDate = new Date(task.taskdate + "T23:59:59");
        if(Number.isNaN(dueDate.getTime()))
            return false;
        const today = new Date();
        today.setHours(0,0,0,0);
        return dueDate < today;
    }

    function getTaskStatusName(status, task){
        if(Number(status) === 2)
            return "Completed";
        if(isTaskOverdue(task))
            return "Overdue";
        if(Number(status) === 1)
            return "Active";
        return "Pending";
    }

    function getAssignedByName(assignedBy){
        if(!assignedBy)
            return "System";
        const owner = users.find((user)=> String(user.id) === String(assignedBy) || String(user.fullname) === String(assignedBy));
        return owner ? owner.fullname : assignedBy;
    }

    function completeTask(taskId){
        if(!taskId)
            return;
        setIsProgress(true);
        callApi("PUT", apibaseurl + "/tasks/" + taskId, {status: 2}, null, completeTaskResponse, getToken());
    }

    function completeTaskResponse(res){
        setIsProgress(false);
        alert(res.message || "Task marked complete.");
        if(res.code === 200){
            loadTasks();
        }
    }

    function addTask(){
        if(taskName.trim() === ""){
            alert("Enter task name");
            return;
        }
        setIsProgress(true);
        callApi("POST", apibaseurl + "/tasks", {task: taskName.trim(), description: taskDescription.trim()}, null, addTaskResponse, getToken());
    }

    function addTaskResponse(res){
        setIsProgress(false);
        alert(res.message || "Task added successfully");
        if(res.code === 200){
            setTaskName("");
            setTaskDescription("");
            setTaskAssignedto("");
            loadTasks();
        }
    }

    function assignTask(){
        if(taskAssignedto === ""){
            alert("Select user");
            return;
        }
        if(selectedTaskId === ""){
            alert("Select task");
            return;
        }
        if(taskDate.trim() === "" || taskHours.trim() === "" || taskMinutes.trim() === ""){
            alert("Enter date, hours and minutes");
            return;
        }

        setIsProgress(true);
        callApi("PUT", apibaseurl + "/tasks/" + selectedTaskId, {
            assignedto: Number(taskAssignedto),
            taskdate: taskDate.trim(),
            taskhours: taskHours.trim(),
            taskminutes: taskMinutes.trim()
        }, null, assignTaskResponse, getToken());
    }

    function assignTaskResponse(res){
        setIsProgress(false);
        alert(res.message || "Task assigned successfully");
        if(res.code === 200){
            setTaskAssignedto("");
            setSelectedTaskId("");
            setTaskDate("");
            setTaskHours("");
            setTaskMinutes("");
            loadTasks();
        }
    }

    function deleteTask(taskId){
        if(window.confirm("Are you sure you want to delete this task?")){
            setIsProgress(true);
            callApi("DELETE", apibaseurl + "/tasks/" + taskId, null, null, deleteTaskResponse, getToken());
        }
    }

    function deleteTaskResponse(res){
        setIsProgress(false);
        alert(res.message || "Task deleted successfully");
        if(res.code === 200){
            loadTasks();
        }
    }

    function addRole(){
        if(roleName.trim() === ""){
            alert("Enter role name");
            return;
        }
        setIsProgress(true);
        callApi("POST", apibaseurl + "/roles", {rolename: roleName.trim()}, null, addRoleResponse, getToken());
    }

    function addRoleResponse(res){
        setIsProgress(false);
        alert(res.message || "Role added successfully");
        if(res.code === 200 || res.role){
            setRoleName("");
            loadRoles();
        }
    }

    function addMenu(){
        if(menuName.trim() === ""){
            alert("Enter menu name");
            return;
        }
        setIsProgress(true);
        callApi("POST", apibaseurl + "/menus", {menuname: menuName.trim()}, null, addMenuResponse, getToken());
    }

    function addMenuResponse(res){
        setIsProgress(false);
        alert(res.message || "Menu added successfully");
        if(res.code === 200 || res.mid){
            setMenuName("");
            loadMenus();
        }
    }

    function handleMenuSelection(mid){
        setSelectedMenus((prev)=> prev.includes(mid) ? prev.filter((m)=>m !== mid) : [...prev, mid]);
    }

    function handleRoleSelection(role){
        setSelectedRole(role);
        if(role === ""){
            setSelectedMenus([]);
            return;
        }
        const mappedMenus = roleMappings
            .filter((mapping)=> Number(mapping.role) === Number(role))
            .map((mapping)=> Number(mapping.mid));
        setSelectedMenus(mappedMenus);
    }

    function mapRoleMenus(){
        if(selectedRole === ""){
            alert("Select role");
            return;
        }
        if(selectedMenus.length === 0){
            alert("Select at least one menu");
            return;
        }
        setIsProgress(true);
        callApi("POST", apibaseurl + "/role-mappings", {role: Number(selectedRole), menuIds: selectedMenus}, null, mapRoleMenusResponse, getToken());
    }

    function mapRoleMenusResponse(res){
        setIsProgress(false);
        alert(res.message || "Role menu mapping saved successfully");
        if(res.code === 200 || Array.isArray(res)){
            setSelectedRole("");
            setSelectedMenus([]);
            loadRoleMappings();
        }
    }

    function getRoleName(roleId){
        const availableRoles = roles.length > 0 ? roles : defaultRoles;
        const foundRole = availableRoles.find((role)=> Number(role.role) === Number(roleId));
        return foundRole ? foundRole.rolename : roleId;
    }

    function getMenuName(menuId){
        const foundMenu = menus.find((menu)=> Number(menu.mid) === Number(menuId));
        return foundMenu ? foundMenu.menu : menuId;
    }

    function getStatusName(status){
        return Number(status) === 1 ? "Active" : "Inactive";
    }

    function getUserName(userId){
        const foundUser = users.find((user)=> Number(user.id) === Number(userId));
        return foundUser ? foundUser.fullname : (userId || "Unassigned");
    }

    function formatTaskDate(dateValue){
        if(!dateValue)
            return "-";
        const [year, month, day] = dateValue.split("-");
        return day && month && year ? `${day}-${month}-${year}` : dateValue;
    }

    function saveProjects(nextProjects){
        setProjects(nextProjects);
        localStorage.setItem("projects", JSON.stringify(nextProjects));
    }

    function loadProjects(){
        const storedProjects = JSON.parse(localStorage.getItem("projects") || "[]");
        setProjects(Array.isArray(storedProjects) ? storedProjects : []);
    }

    function addProject(){
        if(projectName.trim() === ""){
            alert("Enter project name");
            return;
        }

        const newProject = {
            id: Date.now(),
            project: projectName.trim(),
            description: projectDescription.trim(),
            mappedTo: "Unmapped",
            status: "Active"
        };

        saveProjects([...projects, newProject]);
        setProjectName("");
        setProjectDescription("");
    }

    function mapProject(){
        if(selectedProjectId === ""){
            alert("Select project");
            return;
        }
        if(projectMappedTo === ""){
            alert("Select user");
            return;
        }

        const nextProjects = projects.map((project)=> Number(project.id) === Number(selectedProjectId)
            ? {...project, mappedTo: projectMappedTo, status: "Mapped"}
            : project
        );

        saveProjects(nextProjects);
        setSelectedProjectId("");
        setProjectMappedTo("");
    }

    function deleteProject(projectId){
        if(window.confirm("Are you sure you want to delete this project?")){
            saveProjects(projects.filter((project)=> Number(project.id) !== Number(projectId)));
            if(Number(selectedProjectId) === Number(projectId))
                setSelectedProjectId("");
        }
    }

    function refreshRolePage(){
        setIsProgress(true);
        loadUsers();
        loadRoles();
        loadMenus();
        loadRoleMappings();
    }

    function renderContent(){
        switch(normalizeMenuName(activeMenu)){
            case "dashboard":
                return (
                    <div className='dashboard-page'>
                        <div className='dashboard-hero'>
                            <div>
                                <p>Micro-Task Hub</p>
                                <h2>Workspace Overview</h2>
                                <span>Track tasks, assign users, and manage access in one control center.</span>
                            </div>
                            <div className='dashboard-stats'>
                                <div><strong>{tasks.length}</strong><span>Tasks</span></div>
                                <div><strong>{users.length}</strong><span>Users</span></div>
                                <div><strong>{roles.length}</strong><span>Roles</span></div>
                            </div>
                        </div>

                        <div className='animation-grid'>
                            <div className='motion-card task-motion'>
                                <div className='motion-header'>
                                    <span></span>
                                    <span></span>
                                    <span></span>
                                </div>
                                <div className='kanban-motion'>
                                    <div className='motion-column'>
                                        <i></i>
                                        <b></b>
                                        <b></b>
                                    </div>
                                    <div className='motion-column'>
                                        <i></i>
                                        <b></b>
                                    </div>
                                    <div className='motion-column'>
                                        <i></i>
                                        <b></b>
                                    </div>
                                    <div className='floating-task'></div>
                                </div>
                                <h3>Task Flow</h3>
                                <p>Animated progress from created tasks to completed work.</p>
                            </div>

                            <div className='motion-card team-motion'>
                                <div className='team-orbit'>
                                    <span className='team-core'></span>
                                    <span className='person p1'></span>
                                    <span className='person p2'></span>
                                    <span className='person p3'></span>
                                    <span className='person p4'></span>
                                </div>
                                <h3>User Assignment</h3>
                                <p>Visualizes users receiving tasks and updates in real time.</p>
                            </div>

                            <div className='motion-card role-motion'>
                                <div className='shield-motion'>
                                    <span></span>
                                    <i></i>
                                    <b></b>
                                </div>
                                <div className='permission-bars'>
                                    <span></span>
                                    <span></span>
                                    <span></span>
                                </div>
                                <h3>Role Permissions</h3>
                                <p>Highlights secure menu mapping for every role.</p>
                            </div>
                        </div>
                    </div>
                );
            case "mytask":
                return (
                    <div className='my-task-page'>
                        <div className='page-top-bar'>
                            <div>
                                <p>Task overview</p>
                                <h2>My Task</h2>
                            </div>
                            <button className='primary-btn' onClick={()=>loadTasks()}>Refresh tasks</button>
                        </div>
                        {overdueTasks.length > 0 && (
                            <div className='task-alert'>
                                <strong>{overdueTasks.length} overdue task{overdueTasks.length > 1 ? 's' : ''} found.</strong>
                                <span>These tasks have passed their target date and need attention.</span>
                                <button onClick={()=>setShowOverduePopup(true)}>View now</button>
                            </div>
                        )}
                        <div className='task-table-wrap'>
                            <table className='task-table'>
                                <thead>
                                    <tr>
                                        <th>#</th>
                                        <th>Task</th>
                                        <th>Due Date</th>
                                        <th>Assigned To</th>
                                        <th>Assigned By</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {tasks.length > 0 ? tasks.map((task, index)=>(
                                        <tr key={task.id} className={isTaskOverdue(task) ? 'overdue-row' : ''}>
                                            <td>{index + 1}</td>
                                            <td>
                                                <strong>{task.task || 'Untitled'}</strong>
                                                <div className='task-description'>{task.description || 'No description provided.'}</div>
                                            </td>
                                            <td>{formatTaskDate(task.taskdate)}</td>
                                            <td>{getUserName(task.assignedto)}</td>
                                            <td>{getAssignedByName(task.assignedby || task.createdBy || task.createdby)}</td>
                                            <td>{getTaskStatusName(task.status, task)}</td>
                                            <td>
                                                {Number(task.status) === 2 ? (
                                                    <button className='disabled-btn' disabled>Completed</button>
                                                ) : (
                                                    <button className='primary-btn' onClick={()=>completeTask(task.id)}>Mark Complete</button>
                                                )}
                                            </td>
                                        </tr>
                                    )) : (
                                        <tr>
                                            <td colSpan='7' className='empty-row'>No task assignments found.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                        {showOverduePopup && overdueTasks.length > 0 && (
                            <div className='popup-overlay'>
                                <div className='popup-card'>
                                    <h3>Overdue Tasks</h3>
                                    <p>The following task{overdueTasks.length > 1 ? 's are' : ' is'} past the target date.</p>
                                    <ul>
                                        {overdueTasks.map((task)=>(
                                            <li key={task.id}>
                                                <strong>{task.task}</strong> — due {formatTaskDate(task.taskdate)}
                                            </li>
                                        ))}
                                    </ul>
                                    <button className='primary-btn' onClick={()=>setShowOverduePopup(false)}>Close</button>
                                </div>
                            </div>
                        )}
                    </div>
                );
            case "taskmanager":
                return (
                    <div>
                        <h2>Task Manager</h2>
                        <div className='task-manager-container'>
                            <div className='task-form'>
                                <h3>Add New Task</h3>
                                <input type='text' placeholder='Task Name' value={taskName} onChange={(e)=>setTaskName(e.target.value)} />
                                <textarea placeholder='Description' value={taskDescription} onChange={(e)=>setTaskDescription(e.target.value)} ></textarea>
                                <button onClick={()=>addTask()}>Add Task</button>
                            </div>
                            <div className='tasks-list'>
                                <div className='task-assign-box'>
                                    <select value={taskAssignedto} onChange={(e)=>setTaskAssignedto(e.target.value)}>
                                        <option value=''>Select User</option>
                                        {users.map((user)=>(
                                            <option key={user.id} value={user.id}>{user.fullname}</option>
                                        ))}
                                    </select>
                                    <select value={selectedTaskId} onChange={(e)=>setSelectedTaskId(e.target.value)}>
                                        <option value=''>Select Task</option>
                                        {tasks.map((task)=>(
                                            <option key={task.id} value={task.id}>{task.task}</option>
                                        ))}
                                    </select>
                                    <input type='date' value={taskDate} onChange={(e)=>setTaskDate(e.target.value)} />
                                    <input type='number' min='0' max='23' placeholder='Hours' value={taskHours} onChange={(e)=>setTaskHours(e.target.value)} />
                                    <input type='number' min='0' max='59' placeholder='Minutes' value={taskMinutes} onChange={(e)=>setTaskMinutes(e.target.value)} />
                                    <button onClick={()=>assignTask()}>Add</button>
                                </div>
                                <div className='task-table-wrap'>
                                    <table className='task-table'>
                                        <thead>
                                            <tr>
                                                <th>S.No</th>
                                                <th>User</th>
                                                <th>Task</th>
                                                <th>Date</th>
                                                <th>Hours</th>
                                                <th>Minutes</th>
                                                <th>Delete</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {tasks && tasks.length > 0 ? tasks.map((task, index)=>(
                                                <tr key={task.id}>
                                                    <td>{index + 1}</td>
                                                    <td>{getUserName(task.assignedto)}</td>
                                                    <td>
                                                        <strong>{task.task}</strong>
                                                        <span>{task.description}</span>
                                                    </td>
                                                    <td>{formatTaskDate(task.taskdate)}</td>
                                                    <td>{task.taskhours || "-"}</td>
                                                    <td>{task.taskminutes || "-"}</td>
                                                    <td><button className='delete-btn' onClick={()=>deleteTask(task.id)}>Delete</button></td>
                                                </tr>
                                            )) : (
                                                <tr>
                                                    <td colSpan='7' className='empty-row'>No tasks found</td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                                <h3>All Tasks</h3>
                                {tasks && tasks.map((task)=>(
                                    <div key={task.id} className='task-item'>
                                        <div className='task-info'>
                                            <p><strong>Task:</strong> {task.task}</p>
                                            <p><strong>Description:</strong> {task.description}</p>
                                            <p><strong>Assigned to:</strong> {getUserName(task.assignedto)}</p>
                                            <p><strong>Status:</strong> {task.status === 1 ? 'Active' : 'Inactive'}</p>
                                        </div>
                                        <button className='delete-btn' onClick={()=>deleteTask(task.id)}>Delete</button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                );
            case "projectmanager":
                return (
                    <div className='project-manager-page'>
                        <h2>ProjectManager</h2>
                        <div className='project-manager-container'>
                            <div className='project-form'>
                                <h3>Add New Project</h3>
                                <input type='text' placeholder='Project Name' value={projectName} onChange={(e)=>setProjectName(e.target.value)} />
                                <textarea placeholder='Description' value={projectDescription} onChange={(e)=>setProjectDescription(e.target.value)}></textarea>
                                <button onClick={()=>addProject()}>Add Project</button>
                            </div>

                            <div className='project-list'>
                                <div className='project-map-box'>
                                    <select value={selectedProjectId} onChange={(e)=>setSelectedProjectId(e.target.value)}>
                                        <option value=''>Select Project</option>
                                        {projects.map((project)=>(
                                            <option key={project.id} value={project.id}>{project.project}</option>
                                        ))}
                                    </select>
                                    <select value={projectMappedTo} onChange={(e)=>setProjectMappedTo(e.target.value)}>
                                        <option value=''>Select User</option>
                                        {users.length > 0 ? users.map((user)=>(
                                            <option key={user.id} value={user.fullname}>{user.fullname}</option>
                                        )) : (
                                            <option value={fullname}>{fullname || "Current User"}</option>
                                        )}
                                    </select>
                                    <button onClick={()=>mapProject()}>Map Project</button>
                                </div>

                                <div className='project-table-wrap'>
                                    <table className='project-table'>
                                        <thead>
                                            <tr>
                                                <th>S.No</th>
                                                <th>Project</th>
                                                <th>Description</th>
                                                <th>Mapped To</th>
                                                <th>Status</th>
                                                <th>Delete</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {projects.length > 0 ? projects.map((project, index)=>(
                                                <tr key={project.id}>
                                                    <td>{index + 1}</td>
                                                    <td>{project.project}</td>
                                                    <td>{project.description || "-"}</td>
                                                    <td>{project.mappedTo}</td>
                                                    <td>{project.status}</td>
                                                    <td><button className='delete-btn' onClick={()=>deleteProject(project.id)}>Delete</button></td>
                                                </tr>
                                            )) : (
                                                <tr>
                                                    <td colSpan='6' className='empty-row'>No projects found</td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>
                );
            case "usermanager":
                return (
                    <div>
                        <h2>User Manager</h2>
                        <div className='users-list'>
                            {users.map((user)=>(
                                <div key={user.id} className='user-item'>
                                    <p><strong>Name:</strong> {user.fullname}</p>
                                    <p><strong>Email:</strong> {user.email}</p>
                                    <p><strong>Phone:</strong> {user.phone}</p>
                                    <p><strong>Role:</strong> {user.role}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                );
            case "myprofile":
                return (
                        <h2>My Profile</h2> 
                );
            case "roles":
                return (
                    <div className='roles-page'>
                        <div className='section-kicker'>Roles</div>

                        <section className='roles-hero'>
                            <div>
                                <p>Access Control</p>
                                <h2>Roles</h2>
                            </div>
                            <div className='roles-summary'>
                                <div className='summary-card'>
                                    <strong>{roles.length}</strong>
                                    <span>Roles</span>
                                </div>
                                <div className='summary-card'>
                                    <strong>{menus.length}</strong>
                                    <span>Menus</span>
                                </div>
                            </div>
                        </section>

                        <div className='roles-actions'>
                            <section className='roles-panel'>
                                <div className='panel-title'>
                                    <span>R</span>
                                    <h3>Create Role</h3>
                                </div>
                                <div className='inline-form'>
                                    <input type='text' placeholder='Role name' value={roleName} onChange={(e)=>setRoleName(e.target.value)} />
                                    <button className='success-btn' onClick={()=>addRole()}>Add Role</button>
                                </div>
                            </section>

                            <section className='roles-panel'>
                                <div className='panel-title menu-title'>
                                    <span>M</span>
                                    <h3>Create Menu</h3>
                                </div>
                                <div className='inline-form'>
                                    <input type='text' placeholder='Menu name' value={menuName} onChange={(e)=>setMenuName(e.target.value)} />
                                    <button className='success-btn' onClick={()=>addMenu()}>Add Menu</button>
                                </div>
                            </section>
                        </div>

                        <section className='roles-panel permissions-panel'>
                            <div className='permissions-header'>
                                <div>
                                    <p>Permissions</p>
                                    <h3>Map Menus With Roles</h3>
                                </div>
                            </div>
                            <div className='permissions-grid'>
                                <select value={selectedRole} onChange={(e)=>handleRoleSelection(e.target.value)}>
                                    <option value=''>Select Role</option>
                                    {(roles.length > 0 ? roles : defaultRoles).map((role)=>(
                                        <option key={role.role} value={role.role}>{role.rolename}</option>
                                    ))}
                                </select>
                                <div className='menu-checklist'>
                                    {menus.map((menu)=>(
                                        <label key={menu.mid} className='menu-check'>
                                            <input type='checkbox' checked={selectedMenus.includes(menu.mid)} onChange={()=>handleMenuSelection(menu.mid)} />
                                            <img src={imgurl + (menu.icon || "dashboard.png")} alt='' onError={(e)=>{e.currentTarget.style.display = "none";}} />
                                            <span>{menu.menu}</span>
                                        </label>
                                    ))}
                                </div>
                                <button className='primary-btn' onClick={()=>mapRoleMenus()}>Add</button>
                            </div>
                            <div className='mapping-table-wrap'>
                                <table className='mapping-table'>
                                    <thead>
                                        <tr>
                                            <th>Role</th>
                                            <th>Menu</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {roleMappings.length > 0 ? roleMappings.map((mapping)=>(
                                            <tr key={`${mapping.role}-${mapping.mid}`}>
                                                <td>{getRoleName(mapping.role)}</td>
                                                <td>{getMenuName(mapping.mid)}</td>
                                            </tr>
                                        )) : (
                                            <tr>
                                                <td colSpan='2' className='empty-row'>No role menu mappings found</td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </section>

                        <section className='roles-panel users-panel'>
                            <div className='users-panel-header'>
                                <div>
                                    <p>Admin</p>
                                    <h3>Users</h3>
                                </div>
                                <button className='primary-btn' onClick={()=>refreshRolePage()}>Refresh</button>
                            </div>
                            <div className='users-table-wrap'>
                                <table className='users-table'>
                                    <thead>
                                        <tr>
                                            <th>Name</th>
                                            <th>Email</th>
                                            <th>Phone</th>
                                            <th>Role</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {users.length > 0 ? users.map((user)=>(
                                            <tr key={user.id}>
                                                <td>{user.fullname}</td>
                                                <td>{user.email}</td>
                                                <td>{user.phone}</td>
                                                <td>{getRoleName(user.role)}</td>
                                                <td>{getStatusName(user.status)}</td>
                                            </tr>
                                        )) : (
                                            <tr>
                                                <td colSpan='5' className='empty-row'>No users found</td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    </div>
                );
            default:
                return <div className='page-section'><h2>{activeMenu}</h2></div>;
        }
    }

    return (
        <div className='home'>
            <div className='home-header'>
                <img src="/logo.png" alt='' />
                <div className='info'>
                    {fullname}
                    <img src="/shutdown.png" alt='' onClick={()=>logout()} />
                </div>
            </div>
            <div className='home-workspace'>
                <div className='home-menus'>
                    <ul>
                        {visibleMenus.filter((m)=> normalizeMenuName(m.menu) !== "roles").map((m)=>(
                            <li key={m.mid || m.menu} className={normalizeMenuName(activeMenu) === normalizeMenuName(m.menu) ? 'active' : ''} onClick={()=>setActiveMenu(m.menu)}><img src={imgurl + getMenuIcon(m.menu, m.icon)} alt='' />{m.menu}</li>
                        ))}
                    </ul>
                    <div className={normalizeMenuName(activeMenu) === "roles" ? 'role-menu-label active-role' : 'role-menu-label'} onClick={()=>setActiveMenu("Roles")}>Roles</div>
                </div>
                <div className='home-content'>{renderContent()}</div>
            </div>
            <div className='home-footer'>Copyright @ 2026. All rights reserved.</div>

            <ProgressBar isProgress={isProgress}/>
        </div>
    );
}

export default Home;
