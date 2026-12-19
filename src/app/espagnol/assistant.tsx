import { LangAssistant } from '../../components/lang/LangAssistant';
import { CourseContext, ES } from '../../lib/course';

export default function Assistant() {
  return (
    <CourseContext.Provider value={ES}>
      <LangAssistant />
    </CourseContext.Provider>
  );
}
