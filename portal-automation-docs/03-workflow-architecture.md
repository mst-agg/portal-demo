# Workflow Architecture

## 🔄 Complete System Workflow

### **High-Level Process Flow**
```
User Creates Job → Job Queue → Automation Engine → AI + Browser Loop → File Download → Notification
```

## 📋 Detailed Workflow Steps

### **Phase 1: Job Initialization**

#### **1.1 User Creates Download Job**
```
User Input:
- Selects portal from configured list
- Defines download criteria (files to get)
- Sets schedule (now, daily, weekly, etc.)
- Chooses notification preferences

System Actions:
- Validates portal configuration exists
- Checks credential availability and validity
- Creates job record in database
- Adds job to execution queue
```

#### **1.2 Job Queue Processing**
```
Queue Manager:
- Monitors pending jobs
- Prioritizes by urgency and schedule
- Checks system resources (browser instances available)
- Initiates job execution when ready

Job States:
- PENDING: Waiting in queue
- STARTING: Initializing browser and AI
- RUNNING: Active automation in progress
- COMPLETING: Finalizing downloads
- COMPLETED: Successfully finished
- FAILED: Error occurred, needs review
- RETRYING: Attempting recovery
```

### **Phase 2: Automation Execution**

#### **2.1 Session Initialization**
```python
# Pseudo-code workflow
def initialize_session(job_id, portal_config):
    # 1. Load portal configuration
    portal = load_portal_config(portal_config.id)
    credentials = decrypt_credentials(portal.credential_id)
    
    # 2. Start browser instance
    browser = launch_playwright_browser(
        headless=True,
        download_folder=job.download_path
    )
    
    # 3. Initialize AI vision model
    ai_model = load_local_vision_model("qwen2-vl-7b")
    
    # 4. Create automation context
    context = AutomationContext(
        browser=browser,
        ai_model=ai_model,
        portal_config=portal,
        credentials=credentials,
        job_settings=job
    )
    
    return context
```

#### **2.2 Portal Login Process**
```python
def execute_login_flow(context):
    steps = context.portal_config.login_instructions
    
    for step in steps:
        # Take screenshot
        screenshot = context.browser.screenshot()
        
        # AI analyzes current state
        analysis = context.ai_model.analyze(
            screenshot=screenshot,
            instruction=step,
            context="login_flow"
        )
        
        # Execute action based on AI analysis
        if analysis.action == "type_text":
            context.browser.fill(analysis.selector, analysis.text)
        elif analysis.action == "click":
            context.browser.click(analysis.coordinates)
        elif analysis.action == "wait":
            wait_for_condition(context, analysis.condition)
        elif analysis.action == "error":
            handle_login_error(context, analysis.error_type)
            
    # Verify successful login
    return verify_login_success(context)
```

#### **2.3 Navigation to Files Section**
```python
def navigate_to_files(context):
    navigation_steps = context.portal_config.navigation_instructions
    
    for step in navigation_steps:
        screenshot = context.browser.screenshot()
        
        ai_response = context.ai_model.analyze(
            screenshot=screenshot,
            instruction=step,
            context="navigation"
        )
        
        execute_action(context, ai_response)
        
        # Verify navigation success
        if step.verification_required:
            verify_page_loaded(context, step.expected_elements)
```

### **Phase 3: File Discovery and Download**

#### **3.1 File Discovery Process**
```python
def discover_files(context):
    download_criteria = context.job_settings.download_criteria
    discovered_files = []
    
    # Handle pagination if portal supports it
    current_page = 1
    max_pages = context.portal_config.max_pages or 10
    
    while current_page <= max_pages:
        screenshot = context.browser.screenshot()
        
        # AI analyzes file listing
        file_analysis = context.ai_model.analyze(
            screenshot=screenshot,
            instruction="identify_downloadable_files",
            criteria=download_criteria
        )
        
        # Extract file information
        page_files = extract_file_metadata(file_analysis)
        
        # Filter files based on criteria
        matching_files = filter_files(page_files, download_criteria)
        discovered_files.extend(matching_files)
        
        # Check for next page
        if not has_next_page(context, file_analysis):
            break
            
        navigate_to_next_page(context)
        current_page += 1
    
    return discovered_files
```

#### **3.2 File Download Execution**
```python
def download_files(context, file_list):
    download_results = []
    
    for file_info in file_list:
        try:
            # Navigate to file if needed
            if file_info.requires_navigation:
                navigate_to_file(context, file_info)
            
            # Take screenshot before download
            pre_download_screenshot = context.browser.screenshot()
            
            # AI identifies download action
            download_action = context.ai_model.analyze(
                screenshot=pre_download_screenshot,
                instruction=f"download_file:{file_info.name}",
                context="file_download"
            )
            
            # Execute download
            execute_download_action(context, download_action)
            
            # Wait for download completion
            download_success = wait_for_download_completion(
                context, 
                file_info.name,
                timeout=300  # 5 minutes
            )
            
            # Record result
            download_results.append({
                "file": file_info.name,
                "status": "success" if download_success else "failed",
                "timestamp": datetime.now(),
                "file_path": get_downloaded_file_path(file_info.name)
            })
            
        except Exception as e:
            download_results.append({
                "file": file_info.name,
                "status": "error",
                "error": str(e),
                "timestamp": datetime.now()
            })
    
    return download_results
```

### **Phase 4: AI-Browser Communication Loop**

#### **4.1 Screenshot-Action Cycle**
```python
class AIBrowserLoop:
    def __init__(self, browser, ai_model):
        self.browser = browser
        self.ai_model = ai_model
        self.action_history = []
        self.screenshot_cache = []
    
    def execute_instruction(self, instruction, max_retries=3):
        for attempt in range(max_retries):
            # Capture current state
            screenshot = self.browser.screenshot()
            page_url = self.browser.url
            
            # AI analyzes and decides action
            ai_response = self.ai_model.analyze(
                screenshot=screenshot,
                instruction=instruction,
                history=self.action_history[-5:],  # Last 5 actions for context
                page_url=page_url
            )
            
            # Validate AI response
            if self.validate_ai_response(ai_response):
                # Execute action
                result = self.execute_action(ai_response)
                
                # Record action
                self.action_history.append({
                    "instruction": instruction,
                    "ai_response": ai_response,
                    "result": result,
                    "timestamp": datetime.now(),
                    "screenshot": screenshot
                })
                
                # Check if instruction completed
                if self.verify_instruction_completed(instruction, ai_response):
                    return True
            
            # Wait before retry
            time.sleep(2)
        
        return False  # Failed after retries
```

#### **4.2 AI Command Processing**
```python
class AICommandProcessor:
    def process_ai_response(self, ai_response):
        """Process AI vision model response and convert to browser actions"""
        
        command = ai_response.command
        
        if command == "/screenshot":
            return self.browser.screenshot()
            
        elif command == "/click":
            coordinates = ai_response.coordinates
            element = ai_response.element_description
            return self.browser.click(coordinates)
            
        elif command == "/type":
            text = ai_response.text
            selector = ai_response.target_field
            return self.browser.fill(selector, text)
            
        elif command == "/wait":
            condition = ai_response.wait_condition
            timeout = ai_response.timeout or 30
            return self.wait_for_condition(condition, timeout)
            
        elif command == "/scroll":
            direction = ai_response.direction
            amount = ai_response.amount
            return self.browser.scroll(direction, amount)
            
        elif command == "/navigate":
            url = ai_response.url
            return self.browser.goto(url)
            
        elif command == "/download_status":
            return self.check_download_status()
            
        elif command == "/error":
            error_type = ai_response.error_type
            return self.handle_error(error_type)
            
        elif command == "/complete":
            return self.finalize_session()
```

### **Phase 5: Error Handling and Recovery**

#### **5.1 Error Detection**
```python
def detect_errors(context, screenshot):
    """AI-powered error detection from screenshots"""
    
    error_analysis = context.ai_model.analyze(
        screenshot=screenshot,
        instruction="detect_errors_and_issues",
        context="error_detection"
    )
    
    error_types = {
        "login_failed": "Credentials rejected or 2FA required",
        "session_timeout": "Portal session expired, need re-login",
        "captcha_detected": "CAPTCHA challenge appeared",
        "loading_timeout": "Page taking too long to load",
        "portal_maintenance": "Portal down for maintenance",
        "file_not_found": "Expected files not available",
        "download_blocked": "Download functionality disabled",
        "permission_denied": "User lacks access permissions"
    }
    
    if error_analysis.error_detected:
        return error_types.get(error_analysis.error_type, "unknown_error")
    
    return None
```

#### **5.2 Recovery Strategies**
```python
class ErrorRecoveryManager:
    def handle_error(self, context, error_type):
        recovery_strategies = {
            "login_failed": self.retry_login_with_fresh_session,
            "session_timeout": self.re_authenticate_session,
            "captcha_detected": self.request_human_intervention,
            "loading_timeout": self.refresh_and_retry,
            "portal_maintenance": self.schedule_retry_later,
            "file_not_found": self.adjust_search_criteria,
            "download_blocked": self.try_alternative_download_method,
            "permission_denied": self.notify_admin_access_issue
        }
        
        recovery_func = recovery_strategies.get(error_type)
        if recovery_func:
            return recovery_func(context)
        else:
            return self.escalate_to_human(context, error_type)
```

### **Phase 6: Completion and Cleanup**

#### **6.1 Session Finalization**
```python
def finalize_automation_session(context, download_results):
    # 1. Close browser session
    context.browser.close()
    
    # 2. Process downloaded files
    processed_files = process_downloaded_files(
        download_results, 
        context.job_settings.file_organization
    )
    
    # 3. Update job status
    update_job_status(
        job_id=context.job_id,
        status="completed",
        files_downloaded=len(processed_files),
        execution_time=context.execution_time,
        results=download_results
    )
    
    # 4. Send notifications
    send_completion_notifications(context, processed_files)
    
    # 5. Clean up resources
    cleanup_temporary_files(context)
    
    # 6. Log audit trail
    log_automation_session(context, download_results)
```

## 🔄 Continuous Monitoring

### **Real-time Status Updates**
- **Progress Tracking**: Each step reports progress percentage
- **Live Screenshots**: Latest browser screenshot available for debugging
- **Action Log**: Real-time log of AI decisions and browser actions
- **Performance Metrics**: Response times, success rates, error counts

### **Health Monitoring**
- **AI Model Performance**: Response time and accuracy tracking
- **Browser Resource Usage**: Memory and CPU monitoring
- **Download Success Rates**: Per-portal performance metrics
- **Error Pattern Analysis**: Identify recurring issues for improvement 