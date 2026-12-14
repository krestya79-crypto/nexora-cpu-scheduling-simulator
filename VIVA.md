# NEXORA viva questions and answers

Questions and answers are provided in English and Egyptian Arabic. Answers describe the current implementation.

## 1. What does NEXORA do?

**English Q:** What is NEXORA?
**English A:** It simulates FCFS, SJF, SRTF, non-preemptive and preemptive Priority, and Round Robin, returning metrics and backend-generated Gantt intervals.

**Egyptian Arabic Q:** NEXORA بتعمل إيه؟
**Egyptian Arabic A:** بيحاكي FCFS وSJF وSRTF وخوارزميات الأولوية بنوعيها وRound Robin، وبيحسب المقاييس وفترات مخطط جانت.

## 2. What is a process in this project?

**English Q:** Which values describe a process?
**English A:** A unique ID, arrival time, positive burst time, and integer priority metadata.

**Egyptian Arabic Q:** إيه البيانات اللي بتمثل العملية هنا؟
**Egyptian Arabic A:** رقم تعريفي مميز، ووقت وصول، ووقت تنفيذ أكبر من صفر، وأولوية محفوظة كبيانات إضافية.

## 3. What is arrival time?

**English Q:** What does arrival time mean?
**English A:** It is the time at which a process first becomes eligible for the ready queue.

**Egyptian Arabic Q:** يعني إيه وقت الوصول؟
**Egyptian Arabic A:** هو الوقت اللي عنده العملية بتبقى متاحة لأول مرة لدخول قائمة الانتظار الجاهزة.

## 4. What is burst time?

**English Q:** What does burst time represent?
**English A:** It is the total CPU time the process needs to finish.

**Egyptian Arabic Q:** وقت التنفيذ Burst Time بيمثل إيه؟
**Egyptian Arabic A:** هو إجمالي وقت المعالج اللي العملية محتاجاه عشان تخلص.

## 5. What does FCFS mean?

**English Q:** How does FCFS choose a process?
**English A:** First Come, First Served runs processes in arrival order and lets each process complete its burst.

**Egyptian Arabic Q:** خوارزمية FCFS بتختار العملية إزاي؟
**Egyptian Arabic A:** أول عملية توصل هي أول عملية تتنفذ، وبتكمل وقت التنفيذ كله قبل ما اللي بعدها تبدأ.

## 6. Is FCFS preemptive?

**English Q:** Can FCFS interrupt a running process?
**English A:** No. In this implementation, the running process completes its full burst.

**Egyptian Arabic Q:** هل FCFS بتوقف العملية وهي شغالة؟
**Egyptian Arabic A:** لأ. في التنفيذ ده العملية بتكمل وقت التنفيذ كله.

## 7. How are equal FCFS arrivals ordered?

**English Q:** What happens when two processes arrive at the same time?
**English A:** Their original input order is preserved, making the tie deterministic.

**Egyptian Arabic Q:** لو عمليتين وصلوا في نفس الوقت، الترتيب بيبقى إزاي؟
**Egyptian Arabic A:** بنحافظ على ترتيب إدخالهم، فالناتج بيكون ثابت ومحدد.

## 8. What is SJF?

**English Q:** How does SJF choose the next process?
**English A:** It picks the arrived process with the shortest burst time.

**Egyptian Arabic Q:** خوارزمية SJF بتختار إزاي؟
**Egyptian Arabic A:** بتختار أقصر عملية من العمليات اللي وصلت وبقت جاهزة.

## 9. Is SJF preemptive here?

**English Q:** Does a newly arrived shorter job interrupt SJF?
**English A:** No. SJF is non-preemptive here; the selected process runs to completion.

**Egyptian Arabic Q:** لو عملية أقصر وصلت، بتوقف اللي شغالة في SJF؟
**Egyptian Arabic A:** لأ. SJF هنا من غير اقتطاع، فالعملية الحالية بتكمل للآخر.

## 10. How are SJF ties broken?

**English Q:** What if available processes have equal burst times?
**English A:** Earlier arrival wins; if arrival is also equal, original input order wins.

**Egyptian Arabic Q:** لو وقت التنفيذ متساوي بين عمليتين، بنفاضل إزاي؟
**Egyptian Arabic A:** اللي وصلت قبل التانية تكسب، ولو وقت الوصول متساوي بنستخدم ترتيب الإدخال.

## 11. What is Round Robin?

**English Q:** How does Round Robin share the CPU?
**English A:** It gives each ready process up to one time quantum, then requeues unfinished work.

**Egyptian Arabic Q:** Round Robin بتوزع المعالج إزاي؟
**Egyptian Arabic A:** بتدي كل عملية جاهزة وقت محدد، ولو مخلصتش بترجع آخر قائمة الانتظار.

## 12. What is a time quantum?

**English Q:** What does the Round Robin quantum control?
**English A:** It is the maximum duration of one uninterrupted RR CPU slice.

**Egyptian Arabic Q:** الـ Time Quantum بيتحكم في إيه؟
**Egyptian Arabic A:** هو أقصى مدة تقدر العملية تشتغلها في المرة الواحدة قبل ما الدور يتنقل.

## 13. What if the quantum is invalid?

**English Q:** What happens if RR receives a zero or missing quantum?
**English A:** The API rejects the request; the quantum must be a positive number.

**Egyptian Arabic Q:** إيه اللي بيحصل لو الـ Quantum بصفر أو مش موجود؟
**Egyptian Arabic A:** الـ API بيرفض الطلب؛ لازم القيمة تكون رقم موجب.

## 14. How are arrivals during an RR slice handled?

**English Q:** When do new arrivals enter the ready queue?
**English A:** At the slice end, arrived processes are enqueued before the unfinished current process is requeued.

**Egyptian Arabic Q:** العمليات الجديدة بتدخل طابور RR إمتى؟
**Egyptian Arabic A:** عند نهاية الشريحة، العمليات اللي وصلت تدخل الأول وبعدها العملية اللي لسه مخلصتش ترجع للطابور.

## 15. What is completion time?

**English Q:** How is completion time defined?
**English A:** It is the clock time at which the process finishes its final CPU execution.

**Egyptian Arabic Q:** يعني إيه Completion Time؟
**Egyptian Arabic A:** هو وقت الساعة اللي العملية بتخلص عنده آخر جزء من تنفيذها.

## 16. What is turnaround time?

**English Q:** How is turnaround calculated?
**English A:** Turnaround time equals completion time minus arrival time.

**Egyptian Arabic Q:** بنحسب Turnaround Time إزاي؟
**Egyptian Arabic A:** وقت الإنهاء ناقص وقت الوصول.

## 17. What is waiting time?

**English Q:** How is waiting time calculated?
**English A:** Waiting time equals turnaround time minus burst time.

**Egyptian Arabic Q:** بنحسب Waiting Time إزاي؟
**Egyptian Arabic A:** وقت الدوران ناقص وقت التنفيذ.

## 18. Why can waiting time use that formula?

**English Q:** Why does turnaround minus burst give waiting time?
**English A:** For this CPU-only model, time after arrival is spent either executing or waiting; subtracting execution leaves waiting.

**Egyptian Arabic Q:** ليه طرح وقت التنفيذ من وقت الدوران بيدينا الانتظار؟
**Egyptian Arabic A:** في نموذجنا البسيط، الوقت بعد الوصول بيتقسم لتنفيذ وانتظار؛ لما نطرح التنفيذ يفضل الانتظار.

## 19. How is average waiting time calculated?

**English Q:** What is average waiting time?
**English A:** It is the sum of each process's waiting time divided by the number of processes.

**Egyptian Arabic Q:** المتوسط الحسابي لوقت الانتظار بيتحسب إزاي؟
**Egyptian Arabic A:** بنجمع أوقات انتظار كل العمليات ونقسم على عدد العمليات.

## 20. How is CPU utilization calculated?

**English Q:** What formula does NEXORA use for CPU utilization?
**English A:** Total burst time divided by elapsed time from time zero to the final completion, multiplied by 100.

**Egyptian Arabic Q:** NEXORA بتحسب استغلال المعالج إزاي؟
**Egyptian Arabic A:** مجموع أوقات التنفيذ على الزمن من صفر لحد آخر عملية تخلص، والناتج في 100.

## 21. Does idle time count in utilization?

**English Q:** What if the first process arrives after time zero?
**English A:** The initial idle interval is included in elapsed time, reducing utilization.

**Egyptian Arabic Q:** لو أول عملية وصلت بعد الزمن صفر، وقت الخمول بيتحسب؟
**Egyptian Arabic A:** أيوه، بيتحسب ضمن الزمن الكلي، فبيقلل نسبة استغلال المعالج.

## 22. How is throughput defined?

**English Q:** What is the throughput formula?
**English A:** Completed process count divided by elapsed time from zero to the final completion.

**Egyptian Arabic Q:** بنحسب Throughput إزاي؟
**Egyptian Arabic A:** عدد العمليات اللي خلصت مقسوم على الزمن من صفر لحد آخر إنهاء.

## 23. What is the Gantt chart showing?

**English Q:** What does each Gantt segment represent?
**English A:** It shows which process (or idle CPU) occupied an interval, with its start and end times.

**Egyptian Arabic Q:** كل جزء في مخطط جانت بيمثل إيه؟
**Egyptian Arabic A:** بيوضح العملية اللي استخدمت المعالج أو فترة الخمول، مع وقت البداية والنهاية.

## 24. Is the Gantt chart hard-coded?

**English Q:** Are chart bars sample decorations?
**English A:** No. The backend creates segments from actual scheduler dispatches and the frontend draws those returned intervals.

**Egyptian Arabic Q:** أعمدة المخطط مرسومة كديكور ثابت؟
**Egyptian Arabic A:** لأ. الـ Backend بيطلع الفترات من التنفيذ الفعلي للخوارزمية والواجهة بترسم النتيجة دي.

## 25. How can a Gantt segment be inspected?

**English Q:** What interaction does a Gantt segment support?
**English A:** Hovering or keyboard-focusing it shows the process ID and exact time interval.

**Egyptian Arabic Q:** أقدر أعرف تفاصيل جزء في مخطط جانت إزاي؟
**Egyptian Arabic A:** حط الماوس عليه أو اختاره بالكيبورد عشان تظهر العملية وفترة الزمن بدقة.

## 26. What is algorithm comparison?

**English Q:** How does the comparison view work?
**English A:** It runs all six algorithm configurations against the same inputs and reports waiting, turnaround, response, utilization, and throughput results.

**Egyptian Arabic Q:** شاشة مقارنة الخوارزميات بتشتغل إزاي؟
**Egyptian Arabic A:** بتشغل الخوارزميات الستة على نفس العمليات، وبتقارن متوسط الانتظار والدوران والاستجابة واستغلال المعالج ومعدل الإنجاز.

## 27. Which RR quantum is used for comparison?

**English Q:** How does comparison choose the RR quantum?
**English A:** It uses the supplied positive quantum; if omitted in the API request, the comparison endpoint uses 2 time units.

**Egyptian Arabic Q:** مقارنة RR بتستخدم Quantum كام؟
**Egyptian Arabic A:** بتستخدم القيمة الموجبة اللي اتبعتت؛ ولو مش موجودة في طلب الـ API، بتستخدم وحدتين زمن.

## 28. What does the analytic selector change?

**English Q:** Which comparison metrics can be plotted?
**English A:** Average waiting, turnaround, and response time, CPU utilization, and throughput. Each chart highlights its best algorithm.

**Egyptian Arabic Q:** اختيار التحليل بيغير عرض إيه؟
**Egyptian Arabic A:** بيوضح متوسط الانتظار والدوران والاستجابة واستغلال المعالج ومعدل الإنجاز، وبيميز أفضل خوارزمية لكل مقياس.

## 29. What do lower waiting bars mean?

**English Q:** Which direction is better for waiting time?
**English A:** Lower average waiting time means processes spend less time waiting in this workload.

**Egyptian Arabic Q:** العمود الأقل في وقت الانتظار معناه إيه؟
**Egyptian Arabic A:** معناه إن العمليات قضت وقت أقل في الانتظار في مجموعة البيانات دي.

## 30. Is one algorithm always best?

**English Q:** Does NEXORA claim one algorithm is best for all workloads?
**English A:** No. Comparison metrics depend on the current arrivals, burst lengths, and RR quantum.

**Egyptian Arabic Q:** هل فيه خوارزمية أحسن دايمًا لكل الحالات؟
**Egyptian Arabic A:** لأ. النتيجة بتعتمد على أوقات الوصول والتنفيذ والـ Quantum في RR.

## 31. What does priority do?

**English Q:** Is priority used to choose a process?
**English A:** Priority is optional for non-priority algorithms. Both priority algorithms require a value for every process; a smaller integer means a higher priority.

**Egyptian Arabic Q:** الأولوية بتأثر في اختيار العملية؟
**Egyptian Arabic A:** الأولوية اختيارية للخوارزميات التانية، لكنها مطلوبة لكل عملية في خوارزميات الأولوية والمقارنة؛ الرقم الأصغر معناه أولوية أعلى.

## 32. How does process creation work?

**English Q:** What does the Add Process action do?
**English A:** It validates the form and sends a POST request to `/api/processes`; duplicate IDs are rejected.

**Egyptian Arabic Q:** زر إضافة عملية بيعمل إيه؟
**Egyptian Arabic A:** بيتأكد من صحة البيانات ويبعتها بطلب POST لـ `/api/processes`؛ الرقم المكرر بيتمنع.

## 33. How does process editing work?

**English Q:** How does the app update an existing process?
**English A:** The form loads its values and sends PUT to `/api/processes/{pid}`; the ID remains fixed while editing.

**Egyptian Arabic Q:** تعديل العملية بيتم إزاي؟
**Egyptian Arabic A:** البيانات بتظهر في النموذج وبتتبعت PUT لـ `/api/processes/{pid}`؛ رقم العملية ما بيتغيرش وقت التعديل.

## 34. How does process deletion work?

**English Q:** What happens when a process is deleted?
**English A:** After confirmation, DELETE removes it from the in-memory queue and previous metrics are cleared.

**Egyptian Arabic Q:** إيه اللي بيحصل لما أمسح عملية؟
**Egyptian Arabic A:** بعد التأكيد، طلب DELETE بيشيلها من قائمة الذاكرة والنتائج القديمة بتتمسح.

## 35. Why are old charts cleared after editing inputs?

**English Q:** Why does a process change clear simulation results?
**English A:** The old results describe different inputs; clearing them avoids presenting stale analytics as current.

**Egyptian Arabic Q:** ليه النتائج القديمة بتتمسح بعد تعديل عملية؟
**Egyptian Arabic A:** لأنها محسوبة لمدخلات مختلفة؛ مسحها بيمنع عرض تحليل قديم كأنه جديد.

## 36. What does FastAPI provide?

**English Q:** What is FastAPI responsible for here?
**English A:** It validates API inputs, exposes CRUD and scheduling routes, returns JSON, and serves the frontend.

**Egyptian Arabic Q:** FastAPI مسؤولة عن إيه في المشروع؟
**Egyptian Arabic A:** بتراجع مدخلات الـ API، وبتوفر عمليات البيانات والجدولة، وبترجع JSON وبتخدم ملفات الواجهة.

## 37. How are request values validated?

**English Q:** What protects the API from invalid process values?
**English A:** Pydantic models constrain IDs, nonnegative arrivals, positive bursts, priority range, and algorithm names.

**Egyptian Arabic Q:** إزاي الـ API بتمنع بيانات العملية الغلط؟
**Egyptian Arabic A:** نماذج Pydantic بتراجع رقم العملية ووقت الوصول ووقت التنفيذ ونطاق الأولوية واسم الخوارزمية.

## 38. Where is process data stored?

**English Q:** Does the current app use a database?
**English A:** No. Process records are stored in memory and reset to the example workload when the server restarts.

**Egyptian Arabic Q:** بيانات العمليات محفوظة في قاعدة بيانات؟
**Egyptian Arabic A:** لأ. البيانات في ذاكرة السيرفر وبتترجع لبيانات المثال لما السيرفر يعيد التشغيل.

## 39. What do the automated tests check?

**English Q:** Which behaviors are covered by pytest?
**English A:** Tests cover all six schedules, preemption, tie-breaking, response and waiting formulas, idle time, RR quanta, CRUD, comparison, validation, and frontend/API serving.

**Egyptian Arabic Q:** اختبارات Pytest بتراجع إيه؟
**Egyptian Arabic A:** بتراجع الجداول الزمنية والمقاييس، والـ Quantum، والخمول، وإضافة وتعديل وحذف العمليات، والمقارنة والـ API.

## 40. How do you run NEXORA?

**English Q:** What commands start the complete application?
**English A:** Install `requirements.txt`, run `npm run build`, then start `python -m uvicorn backend.main:app --reload` and open port 8000.

**Egyptian Arabic Q:** أشغل NEXORA كاملة بإيه؟
**Egyptian Arabic A:** ثبت الحزم من `requirements.txt`، وبعدها شغل `npm run build`، ثم `python -m uvicorn backend.main:app --reload` وافتح المنفذ 8000.

## 41. What is the difference between preemptive and non-preemptive scheduling?

**English Q:** When can the CPU take work away from a running process?
**English A:** Preemptive scheduling can switch at a scheduling event. In non-preemptive scheduling, the selected process completes its burst first.

**Egyptian Arabic Q:** إيه الفرق بين الجدولة باقتطاع ومن غير اقتطاع؟
**Egyptian Arabic A:** في الاقتطاع ممكن المعالج يوقف العملية عند حدث جدولة. من غير اقتطاع العملية بتكمل وقت التنفيذ الأول.

## 42. How does SRTF choose the next process?

**English Q:** What value does SRTF compare?
**English A:** It compares remaining burst times for ready processes and reevaluates at each arrival or completion.

**Egyptian Arabic Q:** SRTF بتقارن إيه عشان تختار العملية؟
**Egyptian Arabic A:** بتقارن الوقت المتبقي للعمليات الجاهزة وبتعيد الاختيار عند وصول عملية أو انتهاء التنفيذ.

## 43. How does SJF differ from SRTF?

**English Q:** Do both algorithms interrupt the running process?
**English A:** No. SJF chooses by total burst when dispatching and runs to completion; SRTF uses remaining time and may preempt.

**Egyptian Arabic Q:** الفرق بين SJF وSRTF إيه؟
**Egyptian Arabic A:** SJF بتختار حسب وقت التنفيذ الكلي ومابتقطعش العملية؛ SRTF بتختار حسب الوقت المتبقي وممكن تقطعها.

## 44. What is an advantage of SJF?

**English Q:** Why can SJF have a low average waiting time?
**English A:** With known burst lengths, running short jobs first can reduce the workload's average waiting time.

**Egyptian Arabic Q:** إيه ميزة SJF؟
**Egyptian Arabic A:** لو أوقات التنفيذ معروفة، تشغيل العمليات القصيرة الأول ممكن يقلل متوسط الانتظار.

## 45. What is a disadvantage of SJF?

**English Q:** What fairness problem can SJF have?
**English A:** Long jobs may starve if short jobs keep arriving, and burst lengths may need to be estimated.

**Egyptian Arabic Q:** إيه عيب SJF؟
**Egyptian Arabic A:** العمليات الطويلة ممكن تفضل مستنية لو القصيرة بتوصل باستمرار، وكمان وقت التنفيذ محتاج تقدير.

## 46. How do the Priority variants differ?

**English Q:** Compare Priority Non-Preemptive and Priority Preemptive.
**English A:** Both choose the smallest priority number. Non-preemptive runs the choice to completion; preemptive can interrupt it for higher priority.

**Egyptian Arabic Q:** الفرق بين Priority بدون اقتطاع وPriority باقتطاع إيه؟
**Egyptian Arabic A:** الاتنين بيختاروا رقم الأولوية الأصغر. بدون اقتطاع العملية بتكمل، وبالاقتطاع أولوية أعلى ممكن توقفها.

## 47. What is the priority convention?

**English Q:** Does a larger priority value mean higher priority?
**English A:** No. NEXORA uses smaller number means higher priority; equal priorities are resolved by arrival and input order.

**Egyptian Arabic Q:** الرقم الأكبر معناه أولوية أعلى؟
**Egyptian Arabic A:** لأ. في NEXORA الرقم الأصغر أولويته أعلى؛ والتعادل بيتحل بوقت الوصول وترتيب الإدخال.

## 48. Can priority scheduling starve a process?

**English Q:** How can starvation happen in priority scheduling?
**English A:** A continuing supply of higher-priority work can delay a lower-priority process. Aging is a known mitigation, but is not implemented here.

**Egyptian Arabic Q:** إزاي ممكن يحصل تجويع في جدولة الأولوية؟
**Egyptian Arabic A:** وصول عمليات بأولوية أعلى باستمرار ممكن يأخر العملية ذات الأولوية الأقل. Aging حل معروف لكنه مش مطبق هنا.

## 49. When is priority required in NEXORA?

**English Q:** Can I leave priority blank?
**English A:** Yes for FCFS, SJF, SRTF, and RR. Both Priority variants and six-way comparison require every process to have a priority.

**Egyptian Arabic Q:** ينفع أسيب الأولوية فاضية؟
**Egyptian Arabic A:** ينفع مع FCFS وSJF وSRTF وRR. لازم تدخل أولوية لكل عملية في نوعي Priority والمقارنة الشاملة.

## 50. What controls a Round Robin context rotation?

**English Q:** When does RR move a process to the back of its queue?
**English A:** An unfinished process goes to the FIFO queue's end after its configured positive time quantum expires.

**Egyptian Arabic Q:** إمتى RR بترجع العملية لآخر الطابور؟
**Egyptian Arabic A:** لما الـ Time Quantum الموجب يخلص والعملية لسه ماخلصتش، بترجع آخر طابور FIFO.

## 51. What is the Round Robin quantum trade-off?

**English Q:** What are the effects of a small and large quantum?
**English A:** A small quantum creates more slices and switching; a large quantum reduces turn frequency and approaches FCFS behavior.

**Egyptian Arabic Q:** إيه تأثير الـ Quantum الصغير والكبير؟
**Egyptian Arabic A:** الصغير بيزود عدد الشرائح والتبديل؛ الكبير بيقلل مرات الدور وبيخلي السلوك أقرب لـ FCFS.

## 52. What does response time measure?

**English Q:** How is response time different from waiting time?
**English A:** Response time measures the delay until the first CPU start. Waiting time includes all time not executing before completion.

**Egyptian Arabic Q:** Response Time مختلفة عن Waiting Time إزاي؟
**Egyptian Arabic A:** زمن الاستجابة بيحسب التأخير لحد أول تشغيل؛ وقت الانتظار بيجمع كل الوقت اللي العملية ماكنتش بتتنفذ فيه قبل ما تخلص.

## 53. Why can a process appear multiple times in the Gantt chart?

**English Q:** What does a repeated process label indicate?
**English A:** It was preempted or its RR quantum ended, then it resumed in a later execution segment.

**Egyptian Arabic Q:** ليه العملية ممكن تظهر أكتر من مرة في مخطط جانت؟
**Egyptian Arabic A:** لأنها اتقطعت أو الـ Quantum بتاعها خلص، وبعد كده رجعت كملت في شريحة تانية.

## 54. How does the backend find SRTF decision points?

**English Q:** Does it simulate every smallest time unit?
**English A:** No. It advances to the next arrival or current completion, then ranks the ready processes again.

**Egyptian Arabic Q:** هل الـ Backend بيحاكي كل وحدة زمن صغيرة في SRTF؟
**Egyptian Arabic A:** لأ. بيتقدم لحد وصول العملية الجاية أو انتهاء الحالية، وبعدها بيرتب العمليات الجاهزة تاني.

## 55. Does NEXORA model context-switch overhead?

**English Q:** Are real operating system switch costs included?
**English A:** No. It models CPU bursts and scheduling intervals; context-switch cost and I/O blocking are outside this simulator's scope.

**Egyptian Arabic Q:** هل NEXORA بتحسب تكلفة تبديل السياق الحقيقية؟
**Egyptian Arabic A:** لأ. بتحاكي وقت المعالج وفترات الجدولة؛ تكلفة التبديل وانتظار I/O مش داخلين في نطاق المحاكي.
