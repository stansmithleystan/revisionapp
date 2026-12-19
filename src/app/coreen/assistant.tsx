import { LangAssistant } from '../../components/lang/LangAssistant';
import { CourseContext, KO } from '../../lib/course';

export default function Assistant() {
  return (
    <CourseContext.Provider value={KO}>
      <LangAssistant />
    </CourseContext.Provider>
  );
}
