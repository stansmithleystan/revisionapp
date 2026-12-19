import { LangAssistant } from '../../components/lang/LangAssistant';
import { CourseContext, CR } from '../../lib/course';

export default function Assistant() {
  return (
    <CourseContext.Provider value={CR}>
      <LangAssistant />
    </CourseContext.Provider>
  );
}
