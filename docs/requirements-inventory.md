# Primera --- Requirements Inventory

## Project information

  Field               Value
  ------------------- --------------------------------------
  Project             Primera
  Team                `2526-sem1-it411-55`
  Source document     Requirements Inventory (36-page PDF)
  Requirement count   22

## SMART goals

### G1

Achieve \>= 90% user account registration and maternal health profile
setup completion rate among pregnant users and administrators within the
current semester.

### G2

Enable \>= 85% of connected users to synchronize smartwatch
physiological metrics (heart rate, steps, sleep, SpO2) within \<= 10
seconds per sync session.

### G3

Increase daily maternal symptom and wellness logging consistency by 80%
through \< 5-second speech-to-text transcription and structured daily
check-ins.

### G4

Provide 100% real-time visibility of gestation progress, fetal
milestones, and personalized weekly wellness goals with \<= 3-second
dashboard load time.

### G5

Improve maternal adherence to recommended prenatal habits (hydration,
movement, rest) to \>= 80% weekly goal completion through automated
insights and warnings.

### G6

Ensure 100% role-based administrative control and audit traceability for
admin accounts without exposing sensitive patient clinical records.

### G7

Maintain \>= 85% daily user engagement with prenatal check-ins and
hydration through customizable local reminders and notification routing.

### G8

Meet 100% of SRS Section 3.4 Performance, Security, and Reliability
benchmarks across Android 9.0+ devices and Firebase cloud services.

## Requirements

All requirements in the inventory are marked **100%** in the source
document's status-percentage column.

  -----------------------------------------------------------------------------------------------------
  Requirement   Goal       Type             Priority   Owner        Requirement summary /    Status
  ID                                                                source-visible details   
  ------------- ---------- ---------------- ---------- ------------ ------------------------ ----------
  `REQ-101`     G1         Functional       Must       Earl Caaway  New user registration;   100%
                                                                    required-field           
                                                                    validation, password     
                                                                    format, and email        
                                                                    uniqueness are visible   
                                                                    in the extracted text.   

  `REQ-102`     G1         Functional       Must       Earl Caaway  User authentication and  100%
                                                       / Niña       maintenance of an active 
                                                       Isabelle     user session.            
                                                       Tupas                                 

  `REQ-103`     G1         Functional       Must       Earl Caaway  Maternal profile setup;  100%
                                                       / Niña       visible fields include   
                                                       Isabelle     height, LMP, EDD, and    
                                                       Tupas        pregnancy-related data.  

  `REQ-201`     G2         Functional       Must       Sheena Mae   Connect smartwatch and   100%
                                                       S. Jaque     grant permissions to     
                                                                    retrieve health metrics. 

  `REQ-202`     G2         Functional       Must       Sheena Mae   Retrieve and validate    100%
                                                       S. Jaque     smartwatch records;      
                                                                    visible metrics include  
                                                                    heart rate, step count,  
                                                                    and sleep                
                                                                    duration/quality.        

  `REQ-301`     G3         Functional       Must       Jeff Lloyd   Capture spoken input     100%
                                                       Selote       using Speech-to-Text and 
                                                                    extract symptom          
                                                                    keywords.                

  `REQ-302`     G3         Functional       Must       Jeff Lloyd   Manual maternal check-in 100%
                                                       Selote       entry; visible examples  
                                                                    include symptoms, mood,  
                                                                    and medication.          

  `REQ-303`     G3         Functional       Must       Jeff Lloyd   View submitted maternal  100%
                                                       Selote       health log entries;      
                                                                    history search/filter    
                                                                    and record deletion are  
                                                                    also visible in the      
                                                                    process description.     

  `REQ-401`     G4         Functional       Must       Niña         Central dashboard        100%
                                                       Isabelle     showing gestation        
                                                       Tupas        countdown, trimester     
                                                                    badge, baby/fetal        
                                                                    milestones, and wellness 
                                                                    goals.                   

  `REQ-501`     G5         Functional       Must       Niña         Calculate habit progress 100%
                                                       Isabelle     and support goal         
                                                       Tupas        completion/updates and   
                                                                    trend charts.            

  `REQ-601`     G6         Functional       Must       Earl Caaway  Administrator            100%
                                                                    authentication and role  
                                                                    authorization; prevent   
                                                                    unauthorized roles from  
                                                                    accessing the admin      
                                                                    area.                    

  `REQ-602`     G6         Functional       Must       Earl Caaway  Admin dashboard with     100%
                                                                    account information and  
                                                                    recent administrative    
                                                                    activity/audit           
                                                                    information.             

  `REQ-603`     G6         Functional       Must       Earl Caaway  Search, create, and edit 100%
                                                                    admin accounts; filter   
                                                                    by name or email and     
                                                                    write an audit log       
                                                                    entry.                   

  `REQ-604`     G6         Functional       Must       Earl Caaway  Enable or disable admin  100%
                                                                    accounts through an      
                                                                    authorized callable      
                                                                    function and show the    
                                                                    updated account status.  

  `REQ-605`     G6         Functional       Must       Earl Caaway  Admin password-reset     100%
                                                                    action; the extracted    
                                                                    text indicates a         
                                                                    generated reset          
                                                                    flow/message.            

  `REQ-606`     G6         Functional       Should     Earl Caaway  View audit logs and      100%
                                                                    export displayed entries 
                                                                    to a CSV file.           

  `REQ-701`     G7         Functional       Should     Jeff Lloyd   View                     100%
                                                       Selote       notifications/wellness   
                                                                    alerts and mark selected 
                                                                    items as read.           

  `REQ-702`     G7         Functional       Should     Jeff Lloyd   Configure and customize  100%
                                                       Selote       scheduled                
                                                                    notification/reminder    
                                                                    preferences.             

  `REQ-703`     G7         Functional       Should     Jeff Lloyd   Generate and deliver     100%
                                                       Selote       wellness reminders at    
                                                                    configured times using   
                                                                    alarm scheduling.        

  `REQ-704`     G7         Functional       Should     Jeff Lloyd   Route a user from a      100%
                                                       Selote       system notification tap  
                                                                    to the appropriate       
                                                                    target screen after      
                                                                    checking the active      
                                                                    session.                 

  `REQ-801`     G8         Non-functional   Must       Earl Caaway  Performance: dashboard   100%
                                                       / All        load within \<= 2        
                                                       Developers   seconds; submission      
                                                                    within \<= 5 seconds;    
                                                                    completion of the        
                                                                    associated flow is       
                                                                    partly clipped in the    
                                                                    source.                  

  `REQ-802`     G8         Non-functional   Must       Earl Caaway  Security: user           100%
                                                       / All        authentication, HTTPS in 
                                                       Developers   transit, encryption at   
                                                                    rest, strict security    
                                                                    rules, and controlled    
                                                                    provider sharing.        

  `REQ-803`     G8         Non-functional   Must       Earl Caaway  Reliability: validate    100%
                                                       / All        inputs, support          
                                                       Developers   automatic                
                                                                    resynchronization and    
                                                                    offline/failure          
                                                                    handling, and perform    
                                                                    regular cloud-related    
                                                                    checks.                  
  -----------------------------------------------------------------------------------------------------

## Requirement coverage by goal

  ------------------------------------------------------------------------
  Goal                  Requirement IDs                              Count
  --------------------- --------------------- ----------------------------
  G1                    `REQ-101`, `REQ-102`,                            3
                        `REQ-103`             

  G2                    `REQ-201`, `REQ-202`                             2

  G3                    `REQ-301`, `REQ-302`,                            3
                        `REQ-303`             

  G4                    `REQ-401`                                        1

  G5                    `REQ-501`                                        1

  G6                    `REQ-601`, `REQ-602`,                            6
                        `REQ-603`, `REQ-604`, 
                        `REQ-605`, `REQ-606`  

  G7                    `REQ-701`, `REQ-702`,                            4
                        `REQ-703`, `REQ-704`  

  G8                    `REQ-801`, `REQ-802`,                            3
                        `REQ-803`             
  ------------------------------------------------------------------------

## Cross-cutting implementation details visible in the source

-   **Authentication and profiles:** user registration, credential
    validation, session persistence, and maternal profile fields such as
    height, LMP, and EDD.
-   **Smartwatch integration:** Health Connect permission handling and
    retrieval/validation of physiological records.
-   **Maternal logging:** speech transcription, symptom extraction,
    structured check-ins, history filtering, and record deletion.
-   **Dashboard and wellness:** gestation calculations, fetal
    milestones, wellness goals, habit progress, and trend charts.
-   **Administration:** role authorization, account management,
    enable/disable actions, password reset, audit logs, and CSV export.
-   **Notifications:** read/unread state, configurable reminders,
    scheduled delivery, and notification-based navigation.
-   **Platform and quality constraints:** Android 9.0+, Firebase cloud
    services, performance, security, and reliability benchmarks.

## Source and transcription notes

- This repository contains the web administrator portal, not the Android audio/AI implementation. No speech-to-text source or tests for REQ-301/REQ-302/REQ-303 are present here; the `transcriptions` Firestore rule only defines patient-owned access. Verify those requirements in the Android application repository.
-   This Markdown file consolidates repeated goal and metadata tables in
    the PDF into one entry per requirement ID.
-   The PDF's requirement-description and input/process/output columns
    are partially clipped or truncated in the extracted source.
    Requirement summaries above include only details legible in the
    document; they are not intended to replace the complete SRS wording.
-   The source labels REQ identifiers using the convention
    `REQ-101 (Goal#|Transaction#)`.
-   The source lists G1--G7 requirements as Functional and G8
    requirements as Non Functional.
-   The source marks REQ-606 and G7 requirements as Should; the other
    listed requirements are marked Must.
-   G1--G6 and G7 goal descriptions repeat across multiple rows in the
    PDF. They are shown once here for readability.

## Original extracted text

The complete text-layer extraction from the source PDF is included below
for traceability. Page breaks are retained as separators. Table layout
may not be preserved exactly.

``` text
   Team                                       2526-sem1-it411-55
Project Name                                            Primera
   Goal ID                                             SMART Goal


     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate
               among pregnant users and administrators within the current semester.

     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate
               among pregnant users and administrators within the current semester.

     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate
               among pregnant users and administrators within the current semester.

     G2        Enable >= 85% of connected users to synchronize smartwatch physiological metrics (heart rate,
               steps, sleep, SpO2) within <= 10 seconds per sync session.

     G2        Enable >= 85% of connected users to synchronize smartwatch physiological metrics (heart rate,
               steps, sleep, SpO2) within <= 10 seconds per sync session.

     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second
               speech-to-text transcription and structured daily check-ins.

     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second
               speech-to-text transcription and structured daily check-ins.

     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second
               speech-to-text transcription and structured daily check-ins.
G4   Provide 100% real-time visibility of gestation progress, fetal milestones, and personalized
     weekly wellness goals with <= 3-second dashboard load time.

G5   Improve maternal adherence to recommended prenatal habits (hydration, movement, rest) to
     >= 80% weekly goal completion through automated insights and warnings.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts
     without exposing sensitive patient clinical records.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts
     without exposing sensitive patient clinical records.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts
     without exposing sensitive patient clinical records.


G6
     Ensure 100% role-based administrative control and audit traceability for admin accounts
     without exposing sensitive patient clinical records.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts
     without exposing sensitive patient clinical records.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts
     without exposing sensitive patient clinical records.

G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through
     customizable local reminders and notification routing.

G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through
     customizable local reminders and notification routing.

G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through
     customizable local reminders and notification routing.
G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through
     customizable local reminders and notification routing.

G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android
     9.0+ devices and Firebase cloud services.

G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android
     9.0+ devices and Firebase cloud services.

G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android
     9.0+ devices and Firebase cloud services.
Note:   REQ-101 (Goal#|Transaction#)
   Team                                       2526-sem1-it411-55
Project Name                                            Primera
   Goal ID                                             SMART Goal                                              Requirement ID


     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate
               among pregnant users and administrators within the current semester.                               REQ-101

     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate
               among pregnant users and administrators within the current semester.                               REQ-102

     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate
               among pregnant users and administrators within the current semester.                               REQ-103

     G2        Enable >= 85% of connected users to synchronize smartwatch physiological metrics (heart rate,
               steps, sleep, SpO2) within <= 10 seconds per sync session.                                         REQ-201

     G2        Enable >= 85% of connected users to synchronize smartwatch physiological metrics (heart rate,
               steps, sleep, SpO2) within <= 10 seconds per sync session.                                         REQ-202

     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second
               speech-to-text transcription and structured daily check-ins.                                       REQ-301

     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second
               speech-to-text transcription and structured daily check-ins.                                       REQ-302

     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second
               speech-to-text transcription and structured daily check-ins.                                       REQ-303
G4   Provide 100% real-time visibility of gestation progress, fetal milestones, and personalized
     weekly wellness goals with <= 3-second dashboard load time.                                   REQ-401

G5   Improve maternal adherence to recommended prenatal habits (hydration, movement, rest) to
     >= 80% weekly goal completion through automated insights and warnings.                        REQ-501

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts
     without exposing sensitive patient clinical records.                                          REQ-601

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts
     without exposing sensitive patient clinical records.                                          REQ-602

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts
     without exposing sensitive patient clinical records.                                          REQ-603


G6
     Ensure 100% role-based administrative control and audit traceability for admin accounts
     without exposing sensitive patient clinical records.                                          REQ-604

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts
     without exposing sensitive patient clinical records.                                          REQ-605

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts
     without exposing sensitive patient clinical records.                                          REQ-606

G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through
     customizable local reminders and notification routing.                                        REQ-701

G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through
     customizable local reminders and notification routing.                                        REQ-702

G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through
     customizable local reminders and notification routing.                                        REQ-703
G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through
     customizable local reminders and notification routing.                                          REQ-704

G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android
     9.0+ devices and Firebase cloud services.                                                       REQ-801

G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android
     9.0+ devices and Firebase cloud services.                                                       REQ-802

G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android
     9.0+ devices and Firebase cloud services.                                                       REQ-803
Note:   REQ-101 (Goal#|Transaction#)
                                                                                                                                         REQ

   Team                                       2526-sem1-it411-55
Project Name                                            Primera
   Goal ID                                             SMART Goal


     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate      The system shall allow new user
               among pregnant users and administrators within the current semester.                            format, and email uniqueness b

     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate      The system shall authenticate re
               among pregnant users and administrators within the current semester.                            maintain an active user session.

     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate      The system shall allow logged-in
               among pregnant users and administrators within the current semester.                            height, LMP, EDD, and pregnanc

     G2        Enable >= 85% of connected users to synchronize smartwatch physiological metrics (heart rate,   The system shall allow users to c
               steps, sleep, SpO2) within <= 10 seconds per sync session.                                      and grant permissions to retriev

     G2        Enable >= 85% of connected users to synchronize smartwatch physiological metrics (heart rate,   The system shall retrieve, valida
               steps, sleep, SpO2) within <= 10 seconds per sync session.                                      step count, sleep duration/quali

     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second      The system shall capture spoken
               speech-to-text transcription and structured daily check-ins.                                    using Speech-to-Text, extract sym

     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second      The system shall allow users to m
               speech-to-text transcription and structured daily check-ins.                                    including symptoms, mood, med

     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second      The system shall allow users to v
               speech-to-text transcription and structured daily check-ins.                                    submitted maternal health log e
                                                                                                   The system shall display a centra
G4   Provide 100% real-time visibility of gestation progress, fetal milestones, and personalized   countdown, trimester badge, ba
     weekly wellness goals with <= 3-second dashboard load time.                                   wellness goals.
                                                                                                   The system shall calculate physiq
G5   Improve maternal adherence to recommended prenatal habits (hydration, movement, rest) to      allow goal completion/updates,
     >= 80% weekly goal completion through automated insights and warnings.                        trend charts.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       The system shall authenticate ad
     without exposing sensitive patient clinical records.                                          and verify administrator role au

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       The system shall display an Adm
     without exposing sensitive patient clinical records.                                          accounts and recent administrat

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       The system shall allow administr
     without exposing sensitive patient clinical records.                                          accounts through authorized ba


G6
     Ensure 100% role-based administrative control and audit traceability for admin accounts       The system shall allow administr
     without exposing sensitive patient clinical records.                                          portal access.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       The system shall allow administr
     without exposing sensitive patient clinical records.                                          without exposing the admin me

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       The system shall allow administr
     without exposing sensitive patient clinical records.                                          file.

G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through           The system shall allow users to v
     customizable local reminders and notification routing.                                        wellness alerts) and mark select

G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through           The system shall allow users to c
     customizable local reminders and notification routing.                                        and customizing scheduled notif

G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through           The system shall generate and d
     customizable local reminders and notification routing.                                        wellness reminders at configure
G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through            The system shall route users to t
     customizable local reminders and notification routing.                                         selected, after verifying an activ
                                                                                                   The system shall load the home
G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android submissions within <= 2 seconds
     9.0+ devices and Firebase cloud services.                                                     within <= 5 seconds, and comple
                                                                                                   The system shall enforce user au
G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android data in transit (HTTPS) and at re
     9.0+ devices and Firebase cloud services.                                                     provider sharing, and maintain a
                                                                                                   The system shall validate all inpu
G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android automatic resynchronization and
     9.0+ devices and Firebase cloud services.                                                     failures, and perform regular clo
Note:   REQ-101 (Goal#|Transaction#)
                                                                                                                                                R

   Team                                       2526-sem1-it411-55
Project Name                                            Primera
   Goal ID                                             SMART Goal
                                                                                                               Input: Username, email, passwo
     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate       Process: Validate required fields
               among pregnant users and administrators within the current semester.                            Firestore user document.
                                                                                                                Output:
                                                                                                               Input:   Persistentemail,
                                                                                                                      Registered   user account
                                                                                                                                         passwo
     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate       Process: Validate login credenti
               among pregnant users and administrators within the current semester.                            session on app launch.
                                                                                                                Output:
                                                                                                               Input:   Authenticated
                                                                                                                      User profile data session
                                                                                                                                        (Birthda
     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate       Process: Validate inputs, compu
               among pregnant users and administrators within the current semester.                            Firestore users document.
                                                                                                                Output:
                                                                                                               Input:   Saved maternal
                                                                                                                      Connect  Smartwatchhealth
                                                                                                                                            trigg
     G2        Enable >= 85% of connected users to synchronize smartwatch physiological metrics (heart rate,    Process: Verify Health Connect
               steps, sleep, SpO2) within <= 10 seconds per sync session.                                      via HealthConnectManager.
                                                                                                                Output:
                                                                                                               Input:   Smartwatch
                                                                                                                      Raw  smartwatchconnection
                                                                                                                                        sensor r
     G2        Enable >= 85% of connected users to synchronize smartwatch physiological metrics (heart rate,    Process: Retrieve records from
               steps, sleep, SpO2) within <= 10 seconds per sync session.                                      Firestore smartwatchHealthReco
                                                                                                                Output:
                                                                                                               Input:   Vitalsaudio
                                                                                                                      Spoken   summary
                                                                                                                                    voicecards,
                                                                                                                                          streamw
     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second       Process: Transcribe speech to te
               speech-to-text transcription and structured daily check-ins.                                    KeywordSymptomExtractor & G
                                                                                                                Output:
                                                                                                               Input:   Real-time
                                                                                                                      Symptom      transcribed
                                                                                                                                selections, moot
     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second       Process: Validate check-in fields
               speech-to-text transcription and structured daily check-ins.                                    CheckinsRepository, update dail
                                                                                                                Output:
                                                                                                               Input:   Check-in
                                                                                                                      Search      submission
                                                                                                                              query             co
                                                                                                                                    string, filter
     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second      Process: Search & filter log histo
               speech-to-text transcription and structured daily check-ins.                                    execute record deletion.
                                                                                                               Output: Filtered history list, det
                                                                                                   Input: Active user session, curre
G4   Provide 100% real-time visibility of gestation progress, fetal milestones, and personalized    Process: Calculate gestation we
     weekly wellness goals with <= 3-second dashboard load time.                                   comparison data, aggregate dail
                                                                                                    Output:
                                                                                                   Input:   Rendered
                                                                                                          Check-in      Maternal
                                                                                                                    history        He
                                                                                                                            logs, sma
G5                                                                                                 summary,   daily goal checklist, an
                                                                                                   (Weekly/Monthly).
     Improve maternal adherence to recommended prenatal habits (hydration, movement, rest) to
     >= 80% weekly goal completion through automated insights and warnings.                         Process: Compute habit progres
                                                                                                   symptom    warning rules
                                                                                                   Input: Administrator      & AI
                                                                                                                          email   recp
                                                                                                                                and
G6                                                                                                  Output:  Habit progress  score
                                                                                                   Authentication, verify the adminca
     Ensure 100% role-based administrative control and audit traceability for admin accounts
                                                                                                   alerts, andadmin.
                                                                                                   role is not analytical trendAdmi
                                                                                                                      Output:   char
     without exposing sensitive patient clinical records.
                                                                                                   unauthorized role.
                                                                                                   Input: Authenticated administra
G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       entries through fetchAdminDash
     without exposing sensitive patient clinical records.                                          count cards and a recent audit a
                                                                                                   Input: Search text, create and ed
G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       accounts list, filter by name or e
     without exposing sensitive patient clinical records.                                          and write an audit log entry for


G6                                                                                                 Input: Enable or disable action o
     Ensure 100% role-based administrative control and audit traceability for admin accounts       callable function that changes th
     without exposing sensitive patient clinical records.                                          Updated account status badge a
                                                                                                   Input: Reset password action on
G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       callable function that generates
     without exposing sensitive patient clinical records.                                          return or display the current pas
                                                                                                   message.
G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       Input: Audit log view request an
     without exposing sensitive patient clinical records.                                          a CSV file from the displayed en
                                                                                                   Input: Notification item tap, Ma
G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through            Process: Fetch stored notificatio
     customizable local reminders and notification routing.                                        update isRead status flag.
                                                                                                    Output:
                                                                                                   Input:    Updated
                                                                                                          Master      unread
                                                                                                                  reminder    counte
                                                                                                                            toggle s
G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through           dialog inputs.
     customizable local reminders and notification routing.                                         Process: Store reminder prefere
                                                                                                   ReminderManager
                                                                                                   Input: AlarmManager & AlarmMan
                                                                                                                         timer trigg
G7                                                                                                  Output: Persisted reminder pre
                                                                                                    Process: Receive alarm broadca
     Maintain >= 85% daily user engagement with prenatal check-ins and hydration through
     customizable local reminders and notification routing.                                        notification item to repository, r
                                                                                                   Output: High-priority system no
                                                                                                      Input: System notification tap or
G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through               Process: Launch MainActivity w
     customizable local reminders and notification routing.                                           SplashViewModel / AppNavGrap
                                                                                                       Output:
                                                                                                      Input:   Directnavigation
                                                                                                             Screen   navigationtaps,
                                                                                                                                  to tar
                                                                                                                                      fo
G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android Process: Asynchronous non-blo
     9.0+ devices and Firebase cloud services.                                                     offloading for Health Connect &
                                                                                                    Output:
                                                                                                   Input:    Fastauth
                                                                                                          User    dashboard    loadma
                                                                                                                      credentials,   (<
                                                                                                   speech  transcription   (<= 5s), sm
G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android confirmations.
     9.0+ devices and Firebase cloud services.                                                      Process: Enforce Firebase Authe
                                                                                                   storage at rest, strict security ru
                                                                                                   Input: User form inputs, networ
G8                                                                                                  Output: Secure authenticated u
     Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android Process: Validate inputs before s
                                                                                                   and activity tracking logs.
     9.0+ devices and Firebase cloud services.                                                     Output: offline banner alert, aut
Note:   REQ-101 (Goal#|Transaction#)
   Team                                       2526-sem1-it411-55
Project Name                                            Primera
   Goal ID                                             SMART Goal                                                Type


     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate      Functional
               among pregnant users and administrators within the current semester.

     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate      Functional
               among pregnant users and administrators within the current semester.

     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate      Functional
               among pregnant users and administrators within the current semester.

     G2        Enable >= 85% of connected users to synchronize smartwatch physiological metrics (heart rate,   Functional
               steps, sleep, SpO2) within <= 10 seconds per sync session.

     G2        Enable >= 85% of connected users to synchronize smartwatch physiological metrics (heart rate,   Functional
               steps, sleep, SpO2) within <= 10 seconds per sync session.

     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second      Functional
               speech-to-text transcription and structured daily check-ins.

     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second      Functional
               speech-to-text transcription and structured daily check-ins.

     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second      Functional
               speech-to-text transcription and structured daily check-ins.
G4   Provide 100% real-time visibility of gestation progress, fetal milestones, and personalized   Functional
     weekly wellness goals with <= 3-second dashboard load time.

G5   Improve maternal adherence to recommended prenatal habits (hydration, movement, rest) to      Functional
     >= 80% weekly goal completion through automated insights and warnings.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       Functional
     without exposing sensitive patient clinical records.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       Functional
     without exposing sensitive patient clinical records.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       Functional
     without exposing sensitive patient clinical records.


G6                                                                                                 Functional
     Ensure 100% role-based administrative control and audit traceability for admin accounts
     without exposing sensitive patient clinical records.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       Functional
     without exposing sensitive patient clinical records.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       Functional
     without exposing sensitive patient clinical records.

G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through           Functional
     customizable local reminders and notification routing.

G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through           Functional
     customizable local reminders and notification routing.

G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through           Functional
     customizable local reminders and notification routing.
G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through               Functional
     customizable local reminders and notification routing.

G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android   Non Functional
     9.0+ devices and Firebase cloud services.

G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android   Non Functional
     9.0+ devices and Firebase cloud services.

G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android   Non Functional
     9.0+ devices and Firebase cloud services.
Note:   REQ-101 (Goal#|Transaction#)
   Team                                       2526-sem1-it411-55
Project Name                                            Primera
   Goal ID                                             SMART Goal                                              Priority


     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate       Must
               among pregnant users and administrators within the current semester.

     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate       Must
               among pregnant users and administrators within the current semester.

     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate       Must
               among pregnant users and administrators within the current semester.

     G2        Enable >= 85% of connected users to synchronize smartwatch physiological metrics (heart rate,    Must
               steps, sleep, SpO2) within <= 10 seconds per sync session.

     G2        Enable >= 85% of connected users to synchronize smartwatch physiological metrics (heart rate,    Must
               steps, sleep, SpO2) within <= 10 seconds per sync session.

     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second       Must
               speech-to-text transcription and structured daily check-ins.

     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second       Must
               speech-to-text transcription and structured daily check-ins.

     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second       Must
               speech-to-text transcription and structured daily check-ins.
G4   Provide 100% real-time visibility of gestation progress, fetal milestones, and personalized   Must
     weekly wellness goals with <= 3-second dashboard load time.

G5   Improve maternal adherence to recommended prenatal habits (hydration, movement, rest) to      Must
     >= 80% weekly goal completion through automated insights and warnings.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       Must
     without exposing sensitive patient clinical records.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       Must
     without exposing sensitive patient clinical records.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       Must
     without exposing sensitive patient clinical records.


G6                                                                                                 Must
     Ensure 100% role-based administrative control and audit traceability for admin accounts
     without exposing sensitive patient clinical records.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       Must
     without exposing sensitive patient clinical records.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       Should
     without exposing sensitive patient clinical records.

G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through           Should
     customizable local reminders and notification routing.

G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through           Should
     customizable local reminders and notification routing.

G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through           Should
     customizable local reminders and notification routing.
G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through             Should
     customizable local reminders and notification routing.

G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android   Must
     9.0+ devices and Firebase cloud services.

G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android   Must
     9.0+ devices and Firebase cloud services.

G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android   Must
     9.0+ devices and Firebase cloud services.
Note:   REQ-101 (Goal#|Transaction#)
   Team                                       2526-sem1-it411-55
Project Name                                            Primera
   Goal ID                                             SMART Goal                                              Status Percenntage


     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate            100%
               among pregnant users and administrators within the current semester.

     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate            100%
               among pregnant users and administrators within the current semester.

     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate            100%
               among pregnant users and administrators within the current semester.

     G2        Enable >= 85% of connected users to synchronize smartwatch physiological metrics (heart rate,         100%
               steps, sleep, SpO2) within <= 10 seconds per sync session.

     G2        Enable >= 85% of connected users to synchronize smartwatch physiological metrics (heart rate,         100%
               steps, sleep, SpO2) within <= 10 seconds per sync session.

     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second            100%
               speech-to-text transcription and structured daily check-ins.

     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second            100%
               speech-to-text transcription and structured daily check-ins.

     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second            100%
               speech-to-text transcription and structured daily check-ins.
G4   Provide 100% real-time visibility of gestation progress, fetal milestones, and personalized   100%
     weekly wellness goals with <= 3-second dashboard load time.

G5   Improve maternal adherence to recommended prenatal habits (hydration, movement, rest) to      100%
     >= 80% weekly goal completion through automated insights and warnings.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       100%
     without exposing sensitive patient clinical records.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       100%
     without exposing sensitive patient clinical records.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       100%
     without exposing sensitive patient clinical records.


G6                                                                                                 100%
     Ensure 100% role-based administrative control and audit traceability for admin accounts
     without exposing sensitive patient clinical records.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       100%
     without exposing sensitive patient clinical records.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       100%
     without exposing sensitive patient clinical records.

G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through           100%
     customizable local reminders and notification routing.

G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through           100%
     customizable local reminders and notification routing.

G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through           100%
     customizable local reminders and notification routing.
G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through             100%
     customizable local reminders and notification routing.

G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android   100%
     9.0+ devices and Firebase cloud services.

G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android   100%
     9.0+ devices and Firebase cloud services.

G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android   100%
     9.0+ devices and Firebase cloud services.
Note:   REQ-101 (Goal#|Transaction#)
   Team                                       2526-sem1-it411-55
Project Name                                            Primera
   Goal ID                                             SMART Goal                                                     Notes /


     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate      Aligned with SRS
               among pregnant users and administrators within the current semester.

     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate      Aligned with SRS
               among pregnant users and administrators within the current semester.

     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate      Aligned with SRS
               among pregnant users and administrators within the current semester.

     G2        Enable >= 85% of connected users to synchronize smartwatch physiological metrics (heart rate,   Aligned with SRS
               steps, sleep, SpO2) within <= 10 seconds per sync session.

     G2        Enable >= 85% of connected users to synchronize smartwatch physiological metrics (heart rate,   Aligned with SRS
               steps, sleep, SpO2) within <= 10 seconds per sync session.

     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second      Aligned with SRS
               speech-to-text transcription and structured daily check-ins.

     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second      Aligned with SRS
               speech-to-text transcription and structured daily check-ins.

     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second      Aligned with SRS
               speech-to-text transcription and structured daily check-ins.
G4   Provide 100% real-time visibility of gestation progress, fetal milestones, and personalized    Aligned with SRS
     weekly wellness goals with <= 3-second dashboard load time.

G5   Improve maternal adherence to recommended prenatal habits (hydration, movement, rest) to       Aligned with SRS
     >= 80% weekly goal completion through automated insights and warnings.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       Aligned with SRS
     without exposing sensitive patient clinical records.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       Aligned with SRS
     without exposing sensitive patient clinical records.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       Aligned with SRS
     without exposing sensitive patient clinical records.


G6                                                                                                 Aligned with SRS
     Ensure 100% role-based administrative control and audit traceability for admin accounts
     without exposing sensitive patient clinical records.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       Aligned with SRS
     without exposing sensitive patient clinical records.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts       Aligned with SRS
     without exposing sensitive patient clinical records.

G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through                 Aligned wi
     customizable local reminders and notification routing.

G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through                 Aligned wi
     customizable local reminders and notification routing.

G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through                 Aligned wi
     customizable local reminders and notification routing.
G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through               Aligned wi
     customizable local reminders and notification routing.

G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android   SRS 3.4 Perfor
     9.0+ devices and Firebase cloud services.

G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android     SRS 3.4 Sec
     9.0+ devices and Firebase cloud services.

G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android    SRS 3.4 Relia
     9.0+ devices and Firebase cloud services.
Note:   REQ-101 (Goal#|Transaction#)
   Team                                       2526-sem1-it411-55
Project Name                                            Primera
   Goal ID                                             SMART Goal                                                           Owner


     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate                Earl Caaway
               among pregnant users and administrators within the current semester.

     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate      Earl Caaway / Niña Isab
               among pregnant users and administrators within the current semester.

     G1        Achieve >= 90% user account registration and maternal health profile setup completion rate      Earl Caaway / Niña Isab
               among pregnant users and administrators within the current semester.

     G2        Enable >= 85% of connected users to synchronize smartwatch physiological metrics (heart rate,        Sheena Mae S. Jaq
               steps, sleep, SpO2) within <= 10 seconds per sync session.

     G2        Enable >= 85% of connected users to synchronize smartwatch physiological metrics (heart rate,        Sheena Mae S. Jaq
               steps, sleep, SpO2) within <= 10 seconds per sync session.

     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second             Jeff Lloyd Selote
               speech-to-text transcription and structured daily check-ins.

     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second             Jeff Lloyd Selote
               speech-to-text transcription and structured daily check-ins.

     G3        Increase daily maternal symptom and wellness logging consistency by 80% through < 5-second             Jeff Lloyd Selote
               speech-to-text transcription and structured daily check-ins.
G4   Provide 100% real-time visibility of gestation progress, fetal milestones, and personalized   Niña Isabelle Tup
     weekly wellness goals with <= 3-second dashboard load time.

G5   Improve maternal adherence to recommended prenatal habits (hydration, movement, rest) to      Niña Isabelle Tup
     >= 80% weekly goal completion through automated insights and warnings.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts          Earl Caaway
     without exposing sensitive patient clinical records.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts          Earl Caaway
     without exposing sensitive patient clinical records.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts          Earl Caaway
     without exposing sensitive patient clinical records.


G6                                                                                                    Earl Caaway
     Ensure 100% role-based administrative control and audit traceability for admin accounts
     without exposing sensitive patient clinical records.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts          Earl Caaway
     without exposing sensitive patient clinical records.

G6   Ensure 100% role-based administrative control and audit traceability for admin accounts          Earl Caaway
     without exposing sensitive patient clinical records.

G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through           Jeff Lloyd Selote
     customizable local reminders and notification routing.

G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through           Jeff Lloyd Selote
     customizable local reminders and notification routing.

G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through           Jeff Lloyd Selote
     customizable local reminders and notification routing.
G7   Maintain >= 85% daily user engagement with prenatal check-ins and hydration through                 Jeff Lloyd Selote
     customizable local reminders and notification routing.

G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android   Earl Caaway / All Dev
     9.0+ devices and Firebase cloud services.

G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android   Earl Caaway / All Dev
     9.0+ devices and Firebase cloud services.

G8   Meet 100% of SRS Section 3.4 Performance, Security, and Reliability benchmarks across Android   Earl Caaway / All Dev
     9.0+ devices and Firebase cloud services.
Note:   REQ-101 (Goal#|Transaction#)
```
