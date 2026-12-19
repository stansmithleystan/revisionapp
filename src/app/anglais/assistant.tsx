import { LangAssistant } from '../../components/lang/LangAssistant';
import { CourseContext, EN } from '../../lib/course';

export default function Assistant() {
  return (
    <CourseContext.Provider value={EN}>
      <LangAssistant />
    </CourseContext.Provider>
  );
}
