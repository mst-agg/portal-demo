# LLM-Playwright Communication Protocol

## 🔄 Communication Architecture

### **Overview**
The system uses a bidirectional communication protocol where:
- **Playwright** provides visual state (screenshots) and executes actions
- **LLM** analyzes visual state and provides specific action commands
- **Controller** orchestrates the communication loop and handles errors

### **Communication Flow**
```
┌─────────────┐    screenshot    ┌─────────────┐    action_cmd    ┌─────────────┐
│  Playwright │ ────────────────→ │ Controller  │ ────────────────→ │ Local LLM   │
│             │                   │             │                   │             │
│  Browser    │ ←──────────────── │ Orchestrator│ ←──────────────── │ Vision Model│
└─────────────┘    execute_cmd    └─────────────┘    ai_response    └─────────────┘
```

## 📡 Message Protocols

### **1. Screenshot Request/Response**

#### **Request to Playwright**
```python
{
    "action": "capture_screenshot",
    "parameters": {
        "full_page": True,
        "quality": 90,
        "format": "png",
        "annotations": {
            "highlight_clickable": True,
            "add_coordinates": True,
            "mark_form_fields": True
        }
    },
    "metadata": {
        "timestamp": "2024-01-15T10:30:00Z",
        "page_url": "https://portal.example.com/login",
        "session_id": "sess_12345"
    }
}
```

#### **Response from Playwright**
```python
{
    "status": "success",
    "data": {
        "screenshot_base64": "iVBORw0KGgoAAAANSUhEUgAA...",
        "dimensions": {"width": 1920, "height": 1080},
        "page_info": {
            "url": "https://portal.example.com/login",
            "title": "Portal Login - Vendor System",
            "ready_state": "complete"
        },
        "clickable_elements": [
            {
                "type": "input",
                "id": "username",
                "coordinates": {"x": 400, "y": 300},
                "bounds": {"x": 350, "y": 285, "width": 200, "height": 30}
            },
            {
                "type": "button",
                "text": "Sign In",
                "coordinates": {"x": 450, "y": 350},
                "bounds": {"x": 400, "y": 335, "width": 100, "height": 30}
            }
        ]
    },
    "timestamp": "2024-01-15T10:30:00.123Z"
}
```

### **2. LLM Analysis Request/Response**

#### **Request to LLM**
```python
{
    "task": "analyze_and_act",
    "context": {
        "current_step": "login_flow",
        "instruction": "Click username field at top-left",
        "portal_config": {
            "name": "Vendor Portal Alpha",
            "login_type": "username_password",
            "quirks": ["has_loading_overlay", "requires_2fa"]
        },
        "session_history": [
            {
                "action": "navigate_to_portal",
                "result": "success",
                "timestamp": "2024-01-15T10:29:45Z"
            }
        ]
    },
    "visual_data": {
        "screenshot_base64": "iVBORw0KGgoAAAANSUhEUgAA...",
        "page_metadata": {
            "url": "https://portal.example.com/login",
            "title": "Portal Login",
            "elements_detected": 15
        }
    },
    "available_commands": [
        "/click", "/type", "/wait", "/scroll", 
        "/screenshot", "/error", "/complete"
    ]
}
```

#### **Response from LLM**
```python
{
    "analysis": {
        "page_state": "login_page_loaded",
        "confidence": 0.95,
        "elements_identified": [
            {
                "type": "input_field",
                "purpose": "username",
                "location": {"x": 400, "y": 300},
                "confidence": 0.98
            },
            {
                "type": "input_field", 
                "purpose": "password",
                "location": {"x": 400, "y": 340},
                "confidence": 0.96
            },
            {
                "type": "button",
                "purpose": "submit_login",
                "text": "Sign In",
                "location": {"x": 450, "y": 380},
                "confidence": 0.97
            }
        ],
        "page_issues": []
    },
    "action": {
        "command": "/click",
        "parameters": {
            "coordinates": {"x": 400, "y": 300},
            "element_type": "input_field",
            "purpose": "focus_username_field"
        },
        "confidence": 0.95,
        "reasoning": "Username field identified at specified location, ready to receive input"
    },
    "next_steps": [
        "After clicking, type the username",
        "Then click password field",
        "Enter password and submit"
    ],
    "timestamp": "2024-01-15T10:30:01.456Z"
}
```

### **3. Action Execution Protocol**

#### **Command Execution Request**
```python
{
    "command": "/click",
    "parameters": {
        "coordinates": {"x": 400, "y": 300},
        "click_type": "left",
        "wait_after": 500,  # milliseconds
        "verify_action": True
    },
    "context": {
        "expected_result": "username_field_focused",
        "timeout": 5000,
        "retry_on_failure": True
    }
}
```

#### **Action Execution Response**
```python
{
    "status": "success",
    "action_performed": {
        "command": "/click",
        "coordinates": {"x": 400, "y": 300},
        "timestamp": "2024-01-15T10:30:01.789Z",
        "execution_time_ms": 120
    },
    "verification": {
        "expected_result": "username_field_focused",
        "actual_result": "input_field_active",
        "verified": True
    },
    "page_changes": {
        "cursor_position": "in_username_field",
        "active_element": "input#username",
        "page_state_changed": True
    }
}
```

## 🛠 Command Reference

### **Browser Commands (Playwright → LLM)**

#### **Navigation Commands**
```python
# Take screenshot
{
    "command": "/screenshot",
    "parameters": {"annotations": True, "full_page": False}
}

# Navigate to URL
{
    "command": "/navigate", 
    "parameters": {"url": "https://example.com", "wait_for": "networkidle"}
}

# Get page information
{
    "command": "/page_info",
    "parameters": {"include_elements": True, "include_forms": True}
}
```

#### **Interaction Commands**
```python
# Click element
{
    "command": "/click",
    "parameters": {
        "coordinates": {"x": 100, "y": 200},
        "click_type": "left|right|double",
        "modifiers": ["ctrl", "shift"]  # optional
    }
}

# Type text
{
    "command": "/type",
    "parameters": {
        "text": "username@example.com",
        "clear_first": True,
        "typing_delay": 50  # ms between keystrokes
    }
}

# Scroll page
{
    "command": "/scroll",
    "parameters": {
        "direction": "down|up|left|right",
        "amount": 500,  # pixels
        "smooth": True
    }
}
```

#### **Wait Commands**
```python
# Wait for element
{
    "command": "/wait_for_element",
    "parameters": {
        "selector": "button:has-text('Submit')",
        "timeout": 5000,
        "state": "visible|hidden|attached"
    }
}

# Wait for loading
{
    "command": "/wait_for_loading",
    "parameters": {
        "indicator": "spinner|progress_bar|overlay",
        "timeout": 30000
    }
}

# Custom wait condition
{
    "command": "/wait_for_condition",
    "parameters": {
        "condition": "page_title_contains('Dashboard')",
        "timeout": 10000
    }
}
```

### **LLM Response Commands**

#### **Analysis Commands**
```python
# Request new screenshot
{
    "command": "/screenshot",
    "reasoning": "Page appears to be loading, need fresh view"
}

# Report completion
{
    "command": "/complete",
    "parameters": {
        "step_completed": "login_flow",
        "next_instruction": "navigate_to_files"
    }
}

# Report error
{
    "command": "/error",
    "parameters": {
        "error_type": "element_not_found|timeout|unexpected_page",
        "description": "Login button not visible after 30 seconds",
        "suggested_action": "refresh_page|retry|human_intervention"
    }
}
```

## 🔁 Communication Patterns

### **1. Basic Action Loop**
```python
async def basic_action_loop(controller, instruction):
    max_iterations = 10
    
    for iteration in range(max_iterations):
        # 1. Capture current state
        screenshot = await controller.playwright.screenshot()
        page_info = await controller.playwright.get_page_info()
        
        # 2. Send to LLM for analysis
        llm_request = {
            "instruction": instruction,
            "screenshot": screenshot,
            "page_info": page_info,
            "iteration": iteration
        }
        
        ai_response = await controller.llm.analyze(llm_request)
        
        # 3. Execute LLM command
        if ai_response.command == "/complete":
            return {"status": "success", "iterations": iteration + 1}
        
        elif ai_response.command == "/error":
            return {"status": "error", "error": ai_response.error}
        
        elif ai_response.command == "/screenshot":
            continue  # Take new screenshot in next iteration
        
        else:
            # Execute browser action
            result = await controller.playwright.execute(ai_response)
            
            if not result.success:
                return {"status": "error", "error": result.error}
        
        # Small delay between iterations
        await asyncio.sleep(1)
    
    return {"status": "timeout", "iterations": max_iterations}
```

### **2. Error Recovery Pattern**
```python
async def error_recovery_loop(controller, error_context):
    recovery_strategies = [
        "refresh_page",
        "clear_cookies_and_retry", 
        "restart_browser_session",
        "human_intervention"
    ]
    
    for strategy in recovery_strategies:
        try:
            # Apply recovery strategy
            await controller.apply_recovery_strategy(strategy)
            
            # Test if recovery worked
            screenshot = await controller.playwright.screenshot()
            
            recovery_check = await controller.llm.analyze({
                "task": "verify_recovery",
                "screenshot": screenshot,
                "original_error": error_context,
                "recovery_applied": strategy
            })
            
            if recovery_check.recovery_successful:
                return {"status": "recovered", "strategy": strategy}
                
        except Exception as e:
            continue  # Try next strategy
    
    return {"status": "recovery_failed"}
```

### **3. File Download Detection Pattern**
```python
async def download_detection_loop(controller, expected_filename):
    check_interval = 2  # seconds
    max_wait_time = 300  # 5 minutes
    iterations = max_wait_time // check_interval
    
    for iteration in range(iterations):
        # Check browser download status
        downloads = await controller.playwright.get_downloads()
        
        # Check filesystem for file
        file_exists = await controller.check_file_downloaded(expected_filename)
        
        # Get screenshot for AI analysis
        screenshot = await controller.playwright.screenshot()
        
        # AI analyzes download state
        download_analysis = await controller.llm.analyze({
            "task": "check_download_status",
            "screenshot": screenshot,
            "expected_file": expected_filename,
            "browser_downloads": downloads,
            "file_system_check": file_exists
        })
        
        if download_analysis.download_complete:
            return {"status": "download_complete", "file": expected_filename}
        
        elif download_analysis.download_failed:
            return {"status": "download_failed", "reason": download_analysis.failure_reason}
        
        elif download_analysis.still_downloading:
            await asyncio.sleep(check_interval)
            continue
        
        else:
            # Unexpected state, take action
            action_response = await controller.llm.analyze({
                "task": "resolve_download_issue",
                "screenshot": screenshot,
                "issue": download_analysis.issue_description
            })
            
            await controller.playwright.execute(action_response)
    
    return {"status": "download_timeout"}
```

## 🔒 Security and Error Handling

### **Message Validation**
```python
def validate_llm_response(response):
    required_fields = ["analysis", "action", "timestamp"]
    
    # Check required fields
    for field in required_fields:
        if field not in response:
            raise ValueError(f"Missing required field: {field}")
    
    # Validate command format
    if response["action"]["command"] not in ALLOWED_COMMANDS:
        raise ValueError(f"Invalid command: {response['action']['command']}")
    
    # Validate coordinates if click command
    if response["action"]["command"] == "/click":
        coords = response["action"]["parameters"]["coordinates"]
        if not (0 <= coords["x"] <= 2000 and 0 <= coords["y"] <= 2000):
            raise ValueError("Invalid click coordinates")
    
    return True
```

### **Communication Timeouts**
```python
COMMUNICATION_TIMEOUTS = {
    "screenshot_capture": 10,      # seconds
    "llm_analysis": 30,            # seconds  
    "action_execution": 15,        # seconds
    "page_load": 60,               # seconds
    "download_completion": 300,    # seconds
}
```

### **Retry Mechanisms**
```python
async def robust_communication(controller, request, max_retries=3):
    for attempt in range(max_retries):
        try:
            response = await controller.send_request(request, timeout=30)
            
            if validate_response(response):
                return response
                
        except TimeoutError:
            if attempt < max_retries - 1:
                await asyncio.sleep(2 ** attempt)  # Exponential backoff
                continue
            else:
                raise
        
        except Exception as e:
            if attempt < max_retries - 1:
                await asyncio.sleep(1)
                continue
            else:
                raise
    
    raise Exception(f"Communication failed after {max_retries} attempts")
``` 